import React, { useState, useEffect } from "react";
import {
  X,
  CheckCheck,
  AlertTriangle,
  Banknote,
  Smartphone,
  CreditCard,
  Layers,
  Printer,
  Tag,
  Calculator,
  Split,
  Loader2,
} from "lucide-react";
import { toast } from "sonner";
import { useOrdersStore } from "../../../store/ordersStore";
import { useProfileStore } from "../../../store/profileStore";
import {
  formatCurrency,
  getSessionOrders,
  getUnresolvedItems,
} from "../../orders/utils/orderUtils";
import { billLines, computeBill, methodLabel, round2, taxRules } from "../../orders/utils/billing";
import SplitPayments, { newSplit, splitError, splitPayload } from "../../orders/components/SplitPayments";
import FieldCounterLabel from "../../orders/components/FieldCounterLabel";
import {
  ORDER_FIELD_LIMITS,
  validateCashTendered,
  validateCustomerMobile,
  validateCustomerName,
  validateFlatDiscount,
  validatePaymentNote,
  validatePaymentRef,
} from "../../orders/utils/orderValidation";

const DISCOUNT_PRESETS = [
  { label: "5%", value: 5 },
  { label: "10%", value: 10 },
  { label: "15%", value: 15 },
  { label: "20%", value: 20 },
];

export default function POSCheckoutDrawer({ session, isOpen, onClose, onSettled }) {
  const profile = useProfileStore((state) => state.profile);
  const orders = useOrdersStore((state) => state.orders);
  const getTableName = useOrdersStore((state) => state.getTableName);
  const serveAllInSession = useOrdersStore((state) => state.serveAllInSession);
  const markSessionPaid = useOrdersStore((state) => state.markSessionPaid);

  const [paymentMethod, setPaymentMethod] = useState("cash");
  const [cashTendered, setCashTendered] = useState("");
  const [paymentRef, setPaymentRef] = useState("");
  const [paymentNote, setPaymentNote] = useState("");
  const [customerMobile, setCustomerMobile] = useState(
    String(session?.customerMobile || "").replace(/\D/g, "").slice(-10)
  );
  const [customerName, setCustomerName] = useState(session?.customerName || "");

  // Discount: "offer" leaves the table's own offer (or no offer) as it is
  const [discountType, setDiscountType] = useState("offer"); // 'offer' | 'none' | 'percent' | 'flat'
  const [discountVal, setDiscountVal] = useState(0);
  const [discountInput, setDiscountInput] = useState("");
  const [splitRows, setSplitRows] = useState(newSplit);
  const [deliveredOk, setDeliveredOk] = useState(false);
  // Amounts the server answered with when they differ from the open bill: a mobile number typed
  // here can unlock an offer for the table.
  const [serverAmounts, setServerAmounts] = useState(null);

  // Live validation states
  const [touched, setTouched] = useState({
    mobile: false,
    name: false,
    discount: false,
    cash: false,
    ref: false,
    note: false,
  });
  const [mobileWarning, setMobileWarning] = useState("");
  const [nameLimitMsg, setNameLimitMsg] = useState("");
  const [refLimitMsg, setRefLimitMsg] = useState("");
  const [noteLimitMsg, setNoteLimitMsg] = useState("");

  const [isServingAll, setIsServingAll] = useState(false);
  const [isSubmitting, setIsSubmitting] = useState(false);

  const sessionKey = session?.id || session?._id;
  useEffect(() => {
    if (isOpen && session) {
      setCustomerMobile(String(session.customerMobile || "").replace(/\D/g, "").slice(-10));
      setCustomerName(session.customerName || "");
      setPaymentMethod("cash");
      setCashTendered("");
      setPaymentRef("");
      setPaymentNote("");
      setDiscountType("offer");
      setSplitRows(newSplit());
      setDeliveredOk(false);
      setServerAmounts(null);
      setDiscountVal(0);
      setDiscountInput("");
      setTouched({
        mobile: false,
        name: false,
        discount: false,
        cash: false,
        ref: false,
        note: false,
      });
      setMobileWarning("");
      setNameLimitMsg("");
      setRefLimitMsg("");
      setNoteLimitMsg("");
    }
  }, [isOpen, sessionKey]);

  if (!isOpen || !session) return null;

  const tableName = getTableName(session.tableId);
  const sessionOrders = getSessionOrders(session, orders);
  const unresolved = getUnresolvedItems(sessionOrders);

  const alreadyClosed = session.status === "completed" && !isSubmitting;

  const itemsList = billLines(sessionOrders);
  const subtotal = session.subtotal ?? round2(itemsList.reduce((sum, i) => sum + i.amount, 0));
  const offerName = session.offerDiscount > 0 ? session.appliedOffer?.name || "Offer" : "";

  // The offer stays unless the counter picks its own discount, which then replaces it.
  const ownDiscount = discountType !== "offer";
  const answered =
    serverAmounts && serverAmounts.openTotal === session.total && serverAmounts.mobile === customerMobile ? serverAmounts : null;
  let discount = (answered || session).discount || 0;
  if (discountType === "none") discount = 0;
  if (discountType === "percent") discount = round2((subtotal * discountVal) / 100);
  if (discountType === "flat") discount = round2(Math.min(subtotal, Math.max(0, discountVal)));

  const { rate: gstRate, chargeType } = taxRules(profile?.gstSettings);
  const amounts = ownDiscount
    ? computeBill({ subtotal, discount, gstSettings: profile?.gstSettings })
    : { gst: (answered || session).gst || 0, roundOff: (answered || session).roundOff || 0, total: (answered || session).total || 0 };
  const calculatedDiscount = discount;
  const calculatedGst = amounts.gst;
  const netTotal = amounts.total;
  const nothingToPay = netTotal <= 0;

  // Cash change due
  const numericTendered = parseFloat(cashTendered) || 0;
  const changeDue = Math.max(0, numericTendered - netTotal);

  // Live errors
  const mobileError =
    customerMobile.length > 0 || mobileWarning
      ? validateCustomerMobile(customerMobile, { nonDigitAttempted: Boolean(mobileWarning) })
      : "";
  const nameError =
    (touched.name || customerName.length > 0 ? validateCustomerName(customerName) : "") ||
    nameLimitMsg;
  const discountError =
    discountType === "flat" && (touched.discount || discountInput !== "")
      ? validateFlatDiscount(discountInput, subtotal)
      : "";
  const cashError =
    paymentMethod === "cash" && (touched.cash || cashTendered !== "")
      ? validateCashTendered(cashTendered, netTotal)
      : "";
  const refError =
    (paymentMethod === "upi" || paymentMethod === "card") && (touched.ref || paymentRef.length > 0)
      ? validatePaymentRef(paymentRef) || refLimitMsg
      : "";
  const noteError =
    (paymentMethod === "card" || paymentMethod === "other") && (touched.note || paymentNote.length > 0)
      ? validatePaymentNote(paymentNote) || noteLimitMsg
      : "";

  // Handlers
  const handleMobileChange = (e) => {
    const raw = e.target.value;
    setTouched((prev) => ({ ...prev, mobile: true }));
    const hadNonDigits = /[^\d]/.test(raw);
    const digitsOnly = raw.replace(/\D/g, "");
    const exceeded = digitsOnly.length > ORDER_FIELD_LIMITS.CUSTOMER_MOBILE;
    const clamped = digitsOnly.slice(0, ORDER_FIELD_LIMITS.CUSTOMER_MOBILE);

    if (hadNonDigits) {
      setMobileWarning("Mobile number can contain digits (0-9) only.");
    } else if (exceeded) {
      setMobileWarning(`Maximum ${ORDER_FIELD_LIMITS.CUSTOMER_MOBILE} digits allowed.`);
    } else {
      setMobileWarning("");
    }
    setCustomerMobile(clamped);
  };

  const handleNameChange = (e) => {
    let val = e.target.value;
    setTouched((prev) => ({ ...prev, name: true }));
    if (val.length > ORDER_FIELD_LIMITS.CUSTOMER_NAME) {
      val = val.slice(0, ORDER_FIELD_LIMITS.CUSTOMER_NAME);
      setNameLimitMsg(`Maximum ${ORDER_FIELD_LIMITS.CUSTOMER_NAME} characters reached.`);
    } else if (val.length === ORDER_FIELD_LIMITS.CUSTOMER_NAME) {
      setNameLimitMsg(`Maximum ${ORDER_FIELD_LIMITS.CUSTOMER_NAME} characters reached.`);
    } else {
      setNameLimitMsg("");
    }
    setCustomerName(val);
  };

  const handleFlatDiscountChange = (e) => {
    const raw = e.target.value;
    setTouched((prev) => ({ ...prev, discount: true }));
    setDiscountInput(raw);
    const parsed = parseFloat(raw);
    setDiscountVal(Number.isNaN(parsed) ? 0 : parsed);
  };

  const handleCashTenderedChange = (e) => {
    setTouched((prev) => ({ ...prev, cash: true }));
    setCashTendered(e.target.value);
  };

  const handlePaymentRefChange = (e) => {
    let val = e.target.value;
    setTouched((prev) => ({ ...prev, ref: true }));
    if (val.length > ORDER_FIELD_LIMITS.PAYMENT_REF) {
      val = val.slice(0, ORDER_FIELD_LIMITS.PAYMENT_REF);
      setRefLimitMsg(`Maximum ${ORDER_FIELD_LIMITS.PAYMENT_REF} characters reached.`);
    } else if (val.length === ORDER_FIELD_LIMITS.PAYMENT_REF) {
      setRefLimitMsg(`Maximum ${ORDER_FIELD_LIMITS.PAYMENT_REF} characters reached.`);
    } else {
      setRefLimitMsg("");
    }
    setPaymentRef(val);
  };

  const handlePaymentNoteChange = (e) => {
    let val = e.target.value;
    setTouched((prev) => ({ ...prev, note: true }));
    if (val.length > ORDER_FIELD_LIMITS.PAYMENT_NOTE) {
      val = val.slice(0, ORDER_FIELD_LIMITS.PAYMENT_NOTE);
      setNoteLimitMsg(`Maximum ${ORDER_FIELD_LIMITS.PAYMENT_NOTE} characters reached.`);
    } else if (val.length === ORDER_FIELD_LIMITS.PAYMENT_NOTE) {
      setNoteLimitMsg(`Maximum ${ORDER_FIELD_LIMITS.PAYMENT_NOTE} characters reached.`);
    } else {
      setNoteLimitMsg("");
    }
    setPaymentNote(val);
  };

  // Mark all unserved items as delivered
  const handleServeAll = async () => {
    setIsServingAll(true);
    try {
      const res = await serveAllInSession(session.id);
      if (res.ok) toast.success(`Marked all ${unresolved.length} items as Delivered.`);
    } catch (err) {
      toast.error(err.message || "Failed to update item statuses.");
    } finally {
      setIsServingAll(false);
    }
  };

  // Quick cash denomination handlers
  const handleExactCash = () => {
    setTouched((prev) => ({ ...prev, cash: true }));
    setCashTendered(String(netTotal));
  };

  const handleNextRound = (step) => {
    setTouched((prev) => ({ ...prev, cash: true }));
    const nextVal = Math.ceil(netTotal / step) * step;
    setCashTendered(String(nextVal === netTotal ? netTotal + step : nextVal));
  };

  const handleAddCash = (amount) => {
    setTouched((prev) => ({ ...prev, cash: true }));
    const curr = parseFloat(cashTendered) || 0;
    const nextVal = Math.min(ORDER_FIELD_LIMITS.CASH_TENDERED_MAX, curr + amount);
    setCashTendered(String(nextVal));
  };

  // Submit Settlement
  const handleConfirmSettlement = async (shouldPrint = true) => {
    setTouched({
      mobile: true,
      name: true,
      discount: true,
      cash: true,
      ref: true,
      note: true,
    });

    const nextMobileErr = customerMobile ? validateCustomerMobile(customerMobile) : "";
    const nextNameErr = validateCustomerName(customerName);
    const nextDiscountErr =
      discountType === "flat" ? validateFlatDiscount(discountInput, subtotal) : "";
    const nextCashErr =
      paymentMethod === "cash" && cashTendered !== ""
        ? validateCashTendered(cashTendered, netTotal)
        : "";
    const nextRefErr =
      paymentMethod === "upi" || paymentMethod === "card"
        ? validatePaymentRef(paymentRef)
        : "";
    const nextNoteErr =
      paymentMethod === "card" || paymentMethod === "other"
        ? validatePaymentNote(paymentNote)
        : "";

    const nextSplitErr = paymentMethod === "split" && !nothingToPay ? splitError(splitRows, netTotal) : "";
    const nextDeliveryErr =
      unresolved.length > 0 && !deliveredOk
        ? "Some items are not delivered yet. Confirm that they reached the table."
        : "";

    const firstErr =
      nextDeliveryErr || nextSplitErr || nextMobileErr || nextNameErr || nextDiscountErr || nextCashErr || nextRefErr || nextNoteErr;

    if (firstErr) {
      toast.error(firstErr);
      return;
    }

    setIsSubmitting(true);
    try {
      const payload = {
        ...(paymentMethod === "split" && !nothingToPay
          ? { payments: splitPayload(splitRows) }
          : { paymentMethod: paymentMethod === "split" ? "cash" : paymentMethod, paymentRef: paymentRef.trim() || undefined }),
        ...(ownDiscount ? { discount: calculatedDiscount } : {}),
        paymentNote: paymentNote.trim() || undefined,
        customerMobile: session.mobileVerified ? undefined : customerMobile || undefined,
        customerName: customerName.trim() || undefined,
        markDelivered: unresolved.length > 0 ? deliveredOk : undefined,
        expectedTotal: netTotal,
      };

      const res = await markSessionPaid(session.id, payload);
      if (!res.ok) {
        // Something was ordered or changed meanwhile: the new amounts are on screen now
        if (res.reason === "unresolved" || res.reason === "bill_changed") setDeliveredOk(false);
        if (res.reason === "bill_changed" && res.data?.total !== undefined) {
          const open = useOrdersStore.getState().sessions.find((s) => s.id === session.id);
          setServerAmounts({ ...res.data, openTotal: open?.total, mobile: customerMobile });
        }
        toast.error(res.message);
        return;
      }

      const paid = res.data;
      toast.success(
        nothingToPay
          ? `${tableName} closed. Nothing to pay.`
          : `${formatCurrency(paid.total)} received for ${tableName} (${methodLabel(paid.paymentMethod)}).`
      );

      onSettled(paid, shouldPrint && Boolean(paid.bill));
    } catch (err) {
      console.error(err);
      toast.error(err.message || "Failed to complete settlement.");
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 bg-black/60 backdrop-blur-xs flex justify-end animate-in fade-in duration-150">
      <div className="w-full max-w-2xl bg-surface h-full shadow-2xl border-l border-theme flex flex-col overflow-hidden animate-in slide-in-from-right duration-200">
        {/* Drawer Header */}
        <div className="px-6 py-4.5 border-b border-theme flex items-center justify-between bg-surface shrink-0">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-xl bg-primary text-white flex items-center justify-center font-bold text-sm shadow-xs">
              POS
            </div>
            <div>
              <div className="flex items-center gap-2">
                <h2 className="text-base font-bold text-theme">{tableName}</h2>
                <span className="text-xs px-2 py-0.5 rounded-full bg-primary/10 text-primary font-semibold">
                  {session.sessionNumber}
                </span>
                {session.billRequested && (
                  <span className="text-[11px] px-2 py-0.5 rounded-full bg-amber-500/15 text-amber-600 font-semibold border border-amber-500/30 animate-pulse">
                    Bill Called
                  </span>
                )}
              </div>
              <p className="text-xs text-secondary mt-0.5">
                Fast Checkout & Payment Settlement Counter
              </p>
            </div>
          </div>
          <button
            onClick={onClose}
            className="p-2 text-secondary hover:text-theme rounded-xl hover:bg-theme transition-colors cursor-pointer"
          >
            <X size={20} />
          </button>
        </div>

        {/* Drawer Body */}
        <div className="flex-1 overflow-y-auto p-6 space-y-6">
          {/* Unresolved items alert */}
          {alreadyClosed && (
            <p role="alert" className="rounded-xl border border-amber-500/30 bg-amber-500/10 p-3.5 text-xs text-amber-700 dark:text-amber-300">
              This table was already closed from another screen. You can find it in the settlement register.
            </p>
          )}
          {unresolved.length > 0 && (
            <div className="bg-amber-500/10 border border-amber-500/30 rounded-xl p-3.5 space-y-2.5 text-xs">
            <div className="flex items-center justify-between gap-3">
              <div className="flex items-center gap-2.5 text-amber-700 dark:text-amber-300">
                <AlertTriangle size={17} className="shrink-0 text-amber-500" />
                <span>
                  <strong>{unresolved.length} item(s)</strong> are still marked Under Process / Pending in kitchen.
                </span>
              </div>
              <button
                type="button"
                onClick={handleServeAll}
                disabled={isServingAll}
                className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-amber-600 hover:bg-amber-700 text-white font-medium text-xs transition-colors shrink-0 cursor-pointer shadow-xs"
              >
                <CheckCheck size={14} />
                {isServingAll ? "Updating..." : "Deliver All"}
              </button>
            </div>
              <label className="flex items-center gap-2 text-theme cursor-pointer min-h-8">
                <input type="checkbox" checked={deliveredOk} onChange={(e) => setDeliveredOk(e.target.checked)} className="w-4 h-4 accent-[var(--color-primary)]" />
                These items reached the table. Mark them delivered when I take the payment.
              </label>
            </div>
          )}

          {/* Itemized summary & Bill Breakdown Grid */}
          <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
            {/* Left Column: Items preview */}
            <div className="bg-primary-light/20 border border-theme rounded-2xl p-4 flex flex-col">
              <div className="flex items-center justify-between pb-2.5 border-b border-theme text-xs font-semibold text-secondary uppercase tracking-wider">
                <span>Ordered Items</span>
                <span>{itemsList.length} unique</span>
              </div>
              <div className="flex-1 max-h-56 overflow-y-auto py-2 space-y-2 pr-1">
                {itemsList.map((item) => (
                  <div key={item.key} className="flex items-center justify-between text-xs">
                    <div className="flex items-center gap-2 truncate pr-2">
                      <span className="w-5 h-5 rounded bg-surface border border-theme text-center font-bold text-[11px] text-theme flex items-center justify-center shrink-0">
                        {item.quantity}
                      </span>
                      <span className="text-theme font-medium truncate">{item.name}</span>
                    </div>
                    <span className="text-theme font-semibold shrink-0">
                      {formatCurrency(item.amount)}
                    </span>
                  </div>
                ))}
              </div>
              <div className="pt-2.5 border-t border-theme flex justify-between text-xs text-secondary">
                <span>Subtotal ({itemsList.reduce((s, i) => s + i.quantity, 0)} units):</span>
                <span className="font-semibold text-theme">{formatCurrency(subtotal)}</span>
              </div>
            </div>

            {/* Right Column: Customer Info & Discounts */}
            <div className="space-y-4">
              {/* Customer Info */}
              <div className="bg-surface border border-theme rounded-2xl p-3.5 space-y-3">
                <span className="text-xs font-semibold text-secondary uppercase tracking-wider block">
                  Customer Information
                </span>

                <div>
                  <FieldCounterLabel
                    htmlFor="pos-customer-mobile"
                    label="Customer Mobile"
                    optional
                    count={customerMobile.length}
                    max={ORDER_FIELD_LIMITS.CUSTOMER_MOBILE}
                    hasError={Boolean(mobileError)}
                  />
                  <div className="flex">
                    <span className="inline-flex items-center px-2.5 rounded-l-xl border border-r-0 border-theme bg-primary-light/20 text-theme text-xs select-none">
                      +91
                    </span>
                    <input
                      id="pos-customer-mobile"
                      type="tel"
                      inputMode="numeric"
                      placeholder="10-digit mobile"
                      value={customerMobile}
                      readOnly={Boolean(session.mobileVerified)}
                      onChange={handleMobileChange}
                      onBlur={() => setTouched((prev) => ({ ...prev, mobile: true }))}
                      className={`w-full px-3 py-2 text-xs rounded-r-xl bg-theme border text-theme focus:outline-none focus:ring-2 transition-colors ${
                        mobileError
                          ? "border-red-400 focus:border-red-500 focus:ring-red-100"
                          : "border-theme focus:border-[var(--color-primary)] focus:ring-[var(--color-primary-light)]"
                      }`}
                    />
                  </div>
                  {session.mobileVerified ? (
                    <p className="text-[11px] text-emerald-600 mt-1">Verified by the customer, so it can&apos;t be changed here</p>
                  ) : mobileError ? (
                    <p className="text-[11px] text-red-500 mt-1">{mobileError}</p>
                  ) : customerMobile.length === ORDER_FIELD_LIMITS.CUSTOMER_MOBILE ? (
                    <p className="text-[11px] text-emerald-600 mt-1">Valid 10-digit mobile number</p>
                  ) : null}
                </div>

                <div>
                  <FieldCounterLabel
                    htmlFor="pos-customer-name"
                    label="Customer Name"
                    optional
                    count={customerName.length}
                    max={ORDER_FIELD_LIMITS.CUSTOMER_NAME}
                    hasError={Boolean(nameError)}
                  />
                  <input
                    id="pos-customer-name"
                    type="text"
                    placeholder="e.g. Aarav Sharma"
                    value={customerName}
                    onChange={handleNameChange}
                    onBlur={() => setTouched((prev) => ({ ...prev, name: true }))}
                    className={`w-full px-3 py-2 text-xs rounded-xl bg-theme border text-theme focus:outline-none focus:ring-2 transition-colors ${
                      nameError
                        ? "border-red-400 focus:border-red-500 focus:ring-red-100"
                        : "border-theme focus:border-[var(--color-primary)] focus:ring-[var(--color-primary-light)]"
                    }`}
                  />
                  {nameError && <p className="text-[11px] text-red-500 mt-1">{nameError}</p>}
                </div>
              </div>

              {/* Discount Section */}
              <div className="bg-surface border border-theme rounded-2xl p-3.5 space-y-2.5">
                <div className="flex items-center justify-between">
                  <span className="text-xs font-semibold text-secondary uppercase tracking-wider flex items-center gap-1.5">
                    <Tag size={13} className="text-primary" /> Apply Discount
                  </span>
                  {calculatedDiscount > 0 && (
                    <span className="text-xs font-bold text-emerald-600 dark:text-emerald-400">
                      -{formatCurrency(calculatedDiscount)}
                    </span>
                  )}
                </div>
                <div className="flex items-center gap-1.5 flex-wrap">
                  {[
                    { id: "offer", label: offerName ? `Offer: ${offerName}` : "No discount", show: true },
                    { id: "none", label: "No discount", show: Boolean(offerName) },
                  ].filter((o) => o.show).map((o) => (
                    <button
                      key={o.id}
                      type="button"
                      onClick={() => setDiscountType(o.id)}
                      className={`px-2.5 py-1 rounded-lg text-xs font-semibold transition-all cursor-pointer ${
                        discountType === o.id
                          ? "bg-primary text-white shadow-xs"
                          : "bg-theme border border-theme text-secondary hover:text-theme"
                      }`}
                    >
                      {o.label}
                    </button>
                  ))}
                  {DISCOUNT_PRESETS.map((p) => (
                    <button
                      key={p.label}
                      type="button"
                      onClick={() => {
                        setDiscountType("percent");
                        setDiscountVal(p.value);
                        setDiscountInput("");
                      }}
                      className={`px-2.5 py-1 rounded-lg text-xs font-semibold transition-all cursor-pointer ${
                        discountType === "percent" && discountVal === p.value
                          ? "bg-primary text-white shadow-xs"
                          : "bg-theme border border-theme text-secondary hover:text-theme"
                      }`}
                    >
                      {p.label}
                    </button>
                  ))}
                  <button
                    type="button"
                    onClick={() => {
                      const initialFlat = Math.min(50, subtotal);
                      setDiscountType("flat");
                      setDiscountVal(initialFlat);
                      setDiscountInput(String(initialFlat));
                      setTouched((prev) => ({ ...prev, discount: true }));
                    }}
                    className={`px-2.5 py-1 rounded-lg text-xs font-semibold transition-all cursor-pointer ${
                      discountType === "flat"
                        ? "bg-primary text-white shadow-xs"
                        : "bg-theme border border-theme text-secondary hover:text-theme"
                    }`}
                  >
                    Custom ₹
                  </button>
                </div>

                {offerName && ownDiscount && (
                  <p className="text-[11px] text-secondary">This replaces the offer &quot;{offerName}&quot; on this bill.</p>
                )}

                {discountType === "flat" && (
                  <div className="pt-1 space-y-1">
                    <div className="flex items-center gap-2">
                      <span className="text-xs text-secondary">₹ Amount:</span>
                      <input
                        type="number"
                        min="0"
                        max={subtotal}
                        value={discountInput}
                        onChange={handleFlatDiscountChange}
                        onBlur={() => setTouched((prev) => ({ ...prev, discount: true }))}
                        placeholder={`0 – ${subtotal}`}
                        className={`w-28 px-2.5 py-1 text-xs rounded-lg bg-theme border text-theme focus:outline-none focus:ring-2 ${
                          discountError
                            ? "border-red-400 focus:border-red-500 focus:ring-red-100"
                            : "border-theme focus:border-[var(--color-primary)] focus:ring-[var(--color-primary-light)]"
                        }`}
                      />
                      <span className="text-[11px] text-secondary">Max {formatCurrency(subtotal)}</span>
                    </div>
                    {discountError && <p className="text-[11px] text-red-500">{discountError}</p>}
                  </div>
                )}
              </div>
            </div>
          </div>

          {/* Payment Method Tabs & Dynamic Calculator */}
          <div className="bg-surface border border-theme rounded-2xl p-5 space-y-4">
            <span className="text-xs font-semibold text-secondary uppercase tracking-wider block">
              Payment Method & Collection
            </span>

            {/* Payment Method Selector */}
            <div className="grid grid-cols-3 sm:grid-cols-5 gap-2">
              {[
                { id: "cash", label: "Cash", icon: Banknote },
                { id: "upi", label: "UPI / QR", icon: Smartphone },
                { id: "card", label: "Card POS", icon: CreditCard },
                { id: "split", label: "Split", icon: Split },
                { id: "other", label: "Other", icon: Layers },
              ].map(({ id, label, icon: Icon }) => (
                <button
                  key={id}
                  type="button"
                  onClick={() => setPaymentMethod(id)}
                  className={`flex flex-col items-center justify-center gap-1.5 p-3 rounded-xl border text-xs font-semibold transition-all cursor-pointer ${
                    paymentMethod === id
                      ? "bg-primary text-white border-primary shadow-sm"
                      : "bg-theme/40 border-theme text-secondary hover:text-theme hover:bg-theme"
                  }`}
                >
                  <Icon size={18} />
                  <span>{label}</span>
                </button>
              ))}
            </div>

            {/* Dynamic Tab Body: CASH */}
            {paymentMethod === "cash" && (
              <div className="pt-2 space-y-3 bg-primary-light/10 border border-theme rounded-xl p-4">
                <div className="flex items-center justify-between">
                  <span className="text-xs font-semibold text-theme flex items-center gap-1.5">
                    <Calculator size={15} className="text-primary" /> Cash Tendered Calculator
                  </span>
                  <span className="text-xs text-secondary">
                    Bill: <strong className="text-theme font-bold">{formatCurrency(netTotal)}</strong>
                  </span>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  <div>
                    <label htmlFor="pos-cash-tendered" className="text-[11px] font-medium text-secondary block mb-1">
                      Cash Received from Customer (₹)
                    </label>
                    <input
                      id="pos-cash-tendered"
                      type="number"
                      min="0"
                      max={ORDER_FIELD_LIMITS.CASH_TENDERED_MAX}
                      placeholder={`e.g. ${netTotal}`}
                      value={cashTendered}
                      onChange={handleCashTenderedChange}
                      onBlur={() => setTouched((prev) => ({ ...prev, cash: true }))}
                      className={`w-full px-3 py-2 text-sm font-bold text-theme rounded-xl bg-surface border focus:outline-none focus:ring-2 ${
                        cashError
                          ? "border-red-400 focus:border-red-500 focus:ring-red-100"
                          : "border-theme focus:border-[var(--color-primary)] focus:ring-[var(--color-primary-light)]"
                      }`}
                    />
                    {cashError && <p className="text-[11px] text-red-500 mt-1">{cashError}</p>}
                  </div>

                  <div className="flex flex-col justify-center bg-surface border border-theme rounded-xl p-3 text-center">
                    <span className="text-[11px] text-secondary">Change Due to Customer:</span>
                    <span
                      className={`text-lg font-bold ${
                        changeDue > 0
                          ? "text-emerald-600 dark:text-emerald-400"
                          : numericTendered >= netTotal
                          ? "text-theme"
                          : "text-amber-600"
                      }`}
                    >
                      {numericTendered >= netTotal
                        ? formatCurrency(changeDue)
                        : `Pending: ${formatCurrency(Math.max(0, netTotal - numericTendered))}`}
                    </span>
                  </div>
                </div>

                {/* Quick denomination buttons */}
                <div className="flex items-center gap-1.5 flex-wrap pt-1">
                  <button
                    type="button"
                    onClick={handleExactCash}
                    className="px-2.5 py-1 rounded-lg bg-surface border border-theme text-xs font-semibold text-primary hover:bg-primary hover:text-white transition-colors cursor-pointer"
                  >
                    Exact ({formatCurrency(netTotal)})
                  </button>
                  <button
                    type="button"
                    onClick={() => handleNextRound(100)}
                    className="px-2.5 py-1 rounded-lg bg-surface border border-theme text-xs font-medium text-theme hover:bg-theme transition-colors cursor-pointer"
                  >
                    Next ₹100
                  </button>
                  <button
                    type="button"
                    onClick={() => handleNextRound(500)}
                    className="px-2.5 py-1 rounded-lg bg-surface border border-theme text-xs font-medium text-theme hover:bg-theme transition-colors cursor-pointer"
                  >
                    Next ₹500
                  </button>
                  <button
                    type="button"
                    onClick={() => handleAddCash(100)}
                    className="px-2 py-1 rounded-lg bg-surface border border-theme text-xs font-medium text-secondary hover:text-theme cursor-pointer"
                  >
                    +₹100
                  </button>
                  <button
                    type="button"
                    onClick={() => handleAddCash(500)}
                    className="px-2 py-1 rounded-lg bg-surface border border-theme text-xs font-medium text-secondary hover:text-theme cursor-pointer"
                  >
                    +₹500
                  </button>
                  <button
                    type="button"
                    onClick={() => handleAddCash(2000)}
                    className="px-2 py-1 rounded-lg bg-surface border border-theme text-xs font-medium text-secondary hover:text-theme cursor-pointer"
                  >
                    +₹2,000
                  </button>
                </div>
              </div>
            )}

            {/* Dynamic Tab Body: UPI */}
            {paymentMethod === "upi" && (
              <div className="pt-2 space-y-3 bg-indigo-500/5 border border-indigo-500/20 rounded-xl p-4">
                <div className="flex flex-col sm:flex-row items-center justify-between gap-4">
                  <div className="space-y-1">
                    <span className="text-xs font-semibold text-theme">
                      UPI payment
                    </span>
                    <p className="text-xs text-secondary leading-relaxed">
                      Ask the customer to scan your UPI QR code, then check that the money has arrived.
                    </p>
                  </div>
                  <div className="text-center shrink-0">
                    <div className="text-xs font-bold text-theme mb-1">Payable Amount</div>
                    <div className="text-xl font-bold text-indigo-600 dark:text-indigo-400 font-mono">
                      {formatCurrency(netTotal)}
                    </div>
                  </div>
                </div>

                <div>
                  <FieldCounterLabel
                    htmlFor="pos-upi-ref"
                    label="UTR / Transaction Reference"
                    optional
                    count={paymentRef.length}
                    max={ORDER_FIELD_LIMITS.PAYMENT_REF}
                    hasError={Boolean(refError)}
                  />
                  <input
                    id="pos-upi-ref"
                    type="text"
                    placeholder="e.g. 329182910245"
                    value={paymentRef}
                    onChange={handlePaymentRefChange}
                    onBlur={() => setTouched((prev) => ({ ...prev, ref: true }))}
                    className={`w-full px-3 py-2 text-xs rounded-xl bg-surface border text-theme focus:outline-none focus:ring-2 ${
                      refError
                        ? "border-red-400 focus:border-red-500 focus:ring-red-100"
                        : "border-theme focus:border-[var(--color-primary)] focus:ring-[var(--color-primary-light)]"
                    }`}
                  />
                  {refError && <p className="text-[11px] text-red-500 mt-1">{refError}</p>}
                </div>
              </div>
            )}

            {/* Dynamic Tab Body: CARD */}
            {paymentMethod === "card" && (
              <div className="pt-2 space-y-3 bg-purple-500/5 border border-purple-500/20 rounded-xl p-4">
                <div className="flex items-center justify-between text-xs font-semibold text-theme">
                  <span>Card POS Terminal Swiped / Dipped</span>
                  <span className="font-bold text-purple-600 dark:text-purple-400">
                    {formatCurrency(netTotal)}
                  </span>
                </div>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  <div>
                    <FieldCounterLabel
                      htmlFor="pos-card-ref"
                      label="POS Approval / Slip No"
                      optional
                      count={paymentRef.length}
                      max={ORDER_FIELD_LIMITS.PAYMENT_REF}
                      hasError={Boolean(refError)}
                    />
                    <input
                      id="pos-card-ref"
                      type="text"
                      placeholder="e.g. TXN-84920"
                      value={paymentRef}
                      onChange={handlePaymentRefChange}
                      onBlur={() => setTouched((prev) => ({ ...prev, ref: true }))}
                      className={`w-full px-3 py-2 text-xs rounded-xl bg-surface border text-theme focus:outline-none focus:ring-2 ${
                        refError
                          ? "border-red-400 focus:border-red-500 focus:ring-red-100"
                          : "border-theme focus:border-[var(--color-primary)] focus:ring-[var(--color-primary-light)]"
                      }`}
                    />
                    {refError && <p className="text-[11px] text-red-500 mt-1">{refError}</p>}
                  </div>
                  <div>
                    <FieldCounterLabel
                      htmlFor="pos-card-note"
                      label="Card Type / Notes"
                      optional
                      count={paymentNote.length}
                      max={ORDER_FIELD_LIMITS.PAYMENT_NOTE}
                      hasError={Boolean(noteError)}
                    />
                    <input
                      id="pos-card-note"
                      type="text"
                      placeholder="e.g. Visa Platinum (last 4: 4821)"
                      value={paymentNote}
                      onChange={handlePaymentNoteChange}
                      onBlur={() => setTouched((prev) => ({ ...prev, note: true }))}
                      className={`w-full px-3 py-2 text-xs rounded-xl bg-surface border text-theme focus:outline-none focus:ring-2 ${
                        noteError
                          ? "border-red-400 focus:border-red-500 focus:ring-red-100"
                          : "border-theme focus:border-[var(--color-primary)] focus:ring-[var(--color-primary-light)]"
                      }`}
                    />
                    {noteError && <p className="text-[11px] text-red-500 mt-1">{noteError}</p>}
                  </div>
                </div>
              </div>
            )}

            {paymentMethod === "split" && (
              <div className="bg-zinc-500/5 border border-theme rounded-xl p-4">
                <SplitPayments rows={splitRows} onChange={setSplitRows} total={netTotal} />
              </div>
            )}

            {/* Dynamic Tab Body: OTHER */}
            {paymentMethod === "other" && (
              <div className="pt-2 space-y-1 bg-zinc-500/5 border border-zinc-500/20 rounded-xl p-4">
                <FieldCounterLabel
                  htmlFor="pos-split-note"
                  label="How was it paid?"
                  optional
                  count={paymentNote.length}
                  max={ORDER_FIELD_LIMITS.PAYMENT_NOTE}
                  hasError={Boolean(noteError)}
                />
                <textarea
                  id="pos-split-note"
                  rows={2}
                  placeholder="e.g. Meal voucher"
                  value={paymentNote}
                  onChange={handlePaymentNoteChange}
                  onBlur={() => setTouched((prev) => ({ ...prev, note: true }))}
                  className={`w-full px-3 py-2 text-xs rounded-xl bg-surface border text-theme focus:outline-none focus:ring-2 resize-none ${
                    noteError
                      ? "border-red-400 focus:border-red-500 focus:ring-red-100"
                      : "border-theme focus:border-[var(--color-primary)] focus:ring-[var(--color-primary-light)]"
                  }`}
                />
                {noteError && <p className="text-[11px] text-red-500 mt-1">{noteError}</p>}
              </div>
            )}
          </div>

          {/* Final Financials Summary Card */}
          <div className="bg-primary-light/30 border border-theme rounded-2xl p-4 space-y-2">
            <div className="flex justify-between text-xs text-secondary">
              <span>Items Subtotal:</span>
              <span className="font-medium text-theme">{formatCurrency(subtotal)}</span>
            </div>
            {calculatedDiscount > 0 && (
              <div className="flex justify-between text-xs text-emerald-600 dark:text-emerald-400 font-medium">
                <span>{ownDiscount ? "Discount" : !offerName ? "Offer and discount" : `Offer: ${offerName}`}:</span>
                <span>-{formatCurrency(calculatedDiscount)}</span>
              </div>
            )}
            {calculatedGst > 0 && (
              <>
                <div className="flex justify-between text-xs text-secondary">
                  <span>CGST {round2(gstRate / 2)}%{chargeType === "inclusive" ? " (included)" : ""}:</span>
                  <span className="font-medium text-theme">{formatCurrency(calculatedGst / 2)}</span>
                </div>
                <div className="flex justify-between text-xs text-secondary">
                  <span>SGST {round2(gstRate / 2)}%{chargeType === "inclusive" ? " (included)" : ""}:</span>
                  <span className="font-medium text-theme">{formatCurrency(calculatedGst / 2)}</span>
                </div>
              </>
            )}
            {Boolean(amounts.roundOff) && (
              <div className="flex justify-between text-xs text-secondary">
                <span>Round off:</span>
                <span className="font-medium text-theme">{formatCurrency(amounts.roundOff)}</span>
              </div>
            )}
            <div className="pt-2 border-t border-theme flex items-baseline justify-between">
              <div>
                <span className="text-xs font-semibold text-secondary uppercase">
                  Net Settlement Payable
                </span>
                <div className="text-xs text-secondary mt-0.5">
                  Includes all food items & taxes
                </div>
              </div>
              <div className="text-2xl font-black text-primary font-mono">
                {formatCurrency(netTotal)}
              </div>
            </div>
          </div>
        </div>

        {/* Drawer Footer Actions */}
        <div className="px-6 py-4 border-t border-theme bg-surface shrink-0 flex items-center justify-between gap-3">
          <button
            type="button"
            disabled={isSubmitting}
            onClick={onClose}
            className="px-4 py-2.5 rounded-xl text-xs font-semibold text-secondary hover:text-theme hover:bg-theme transition-colors cursor-pointer disabled:opacity-50 disabled:cursor-not-allowed"
          >
            Cancel
          </button>
          <div className="flex items-center gap-2">
            <button
              type="button"
              disabled={isSubmitting || alreadyClosed}
              onClick={() => handleConfirmSettlement(false)}
              className="inline-flex items-center gap-1.5 px-4 py-2.5 rounded-xl border border-theme bg-surface hover:bg-theme text-theme text-xs font-semibold transition-colors cursor-pointer disabled:opacity-50 disabled:cursor-not-allowed"
            >
              {isSubmitting && <Loader2 size={14} className="animate-spin shrink-0" />}
              <span>{isSubmitting ? "Settling..." : "Settle only"}</span>
            </button>
            <button
              type="button"
              disabled={isSubmitting || alreadyClosed}
              onClick={() => handleConfirmSettlement(true)}
              className="inline-flex items-center gap-2 px-5 py-2.5 rounded-xl bg-primary text-white text-xs font-semibold hover:bg-[var(--color-primary-hover,#e03131)] transition-colors cursor-pointer shadow-sm disabled:opacity-50 disabled:cursor-not-allowed"
            >
              {isSubmitting ? <Loader2 size={16} className="animate-spin shrink-0" /> : <Printer size={16} />}
              <span>{isSubmitting ? "Settling..." : `Settle & show bill (${formatCurrency(netTotal)})`}</span>
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
