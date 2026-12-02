import React, { useState, useMemo } from "react";
import { 
  X, 
  CheckCheck, 
  CheckCircle2, 
  AlertTriangle, 
  Banknote, 
  Smartphone, 
  CreditCard, 
  Layers, 
  Printer, 
  Percent, 
  Tag, 
  User, 
  Phone, 
  ChevronRight,
  Sparkles,
  Calculator
} from "lucide-react";
import { toast } from "sonner";
import { useOrdersStore } from "../../../store/ordersStore";
import { useProfileStore } from "../../../store/profileStore";
import { 
  formatCurrency, 
  getActiveQty, 
  getSessionOrders, 
  getUnresolvedItems,
  getSessionSubtotal 
} from "../../orders/utils/orderUtils";

const DISCOUNT_PRESETS = [
  { label: "0%", value: 0 },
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
  const [customerMobile, setCustomerMobile] = useState(session?.customerMobile || "");
  const [customerName, setCustomerName] = useState(session?.customerName || "");
  
  // Discount state
  const [discountType, setDiscountType] = useState("none"); // 'none' | 'percent' | 'flat'
  const [discountVal, setDiscountVal] = useState(0);
  const [discountReason, setDiscountReason] = useState("");

  const [isServingAll, setIsServingAll] = useState(false);
  const [isSubmitting, setIsSubmitting] = useState(false);

  if (!isOpen || !session) return null;

  const tableName = getTableName(session.tableId);
  const sessionOrders = getSessionOrders(session, orders);
  const unresolved = getUnresolvedItems(sessionOrders);

  // Consolidate billed items
  const consolidated = {};
  sessionOrders
    .filter((o) => o.status !== "cancelled")
    .forEach((order) => {
      (order.items || []).forEach((item) => {
        const liveQty = getActiveQty(item);
        if (liveQty <= 0) return;
        const key = item.menuItemId || item.name;
        if (consolidated[key]) {
          consolidated[key].quantity += liveQty;
          consolidated[key].total += item.price * liveQty;
        } else {
          consolidated[key] = {
            name: item.name,
            quantity: liveQty,
            price: item.price,
            total: item.price * liveQty,
          };
        }
      });
    });

  const itemsList = Object.values(consolidated);
  const subtotal = itemsList.reduce((sum, i) => sum + i.total, 0);

  // Discount calculation
  let calculatedDiscount = 0;
  if (discountType === "percent" && discountVal > 0) {
    calculatedDiscount = Math.round((subtotal * discountVal) / 100);
  } else if (discountType === "flat" && discountVal > 0) {
    calculatedDiscount = Math.min(subtotal, Math.round(discountVal));
  } else {
    calculatedDiscount = session.discount || 0;
  }

  // GST calculation
  const isGstEnabled = Boolean(profile?.gstSettings?.enabled);
  const gstRate = Number(profile?.gstSettings?.percentage ?? 5);
  const chargeType = profile?.gstSettings?.chargeType || "exclusive";

  let calculatedGst = 0;
  let netTotal = 0;
  const taxableAmount = Math.max(0, subtotal - calculatedDiscount);

  if (isGstEnabled && gstRate > 0) {
    if (chargeType === "inclusive") {
      calculatedGst = Math.round(taxableAmount * (gstRate / (100 + gstRate)));
      netTotal = taxableAmount;
    } else {
      calculatedGst = Math.round(taxableAmount * (gstRate / 100));
      netTotal = taxableAmount + calculatedGst;
    }
  } else {
    calculatedGst = 0;
    netTotal = taxableAmount;
  }

  // Cash change due
  const numericTendered = parseFloat(cashTendered) || 0;
  const changeDue = Math.max(0, numericTendered - netTotal);

  // Mark all unserved items as delivered
  const handleServeAll = async () => {
    setIsServingAll(true);
    try {
      await serveAllInSession(session.id);
      toast.success(`Marked all ${unresolved.length} items as Delivered.`);
    } catch (err) {
      toast.error(err.message || "Failed to update item statuses.");
    } finally {
      setIsServingAll(false);
    }
  };

  // Quick cash denomination handlers
  const handleExactCash = () => {
    setCashTendered(String(netTotal));
  };

  const handleNextRound = (step) => {
    const nextVal = Math.ceil(netTotal / step) * step;
    setCashTendered(String(nextVal === netTotal ? netTotal + step : nextVal));
  };

  const handleAddCash = (amount) => {
    const curr = parseFloat(cashTendered) || 0;
    setCashTendered(String(curr + amount));
  };

  // Submit Settlement
  const handleConfirmSettlement = async (shouldPrint = true) => {
    setIsSubmitting(true);
    try {
      const payload = {
        paymentMethod,
        discount: calculatedDiscount,
        paymentRef: paymentRef || undefined,
        paymentNote: paymentNote || discountReason || undefined,
        customerMobile: customerMobile || undefined,
        customerName: customerName || undefined,
        force: true,
      };

      const res = await markSessionPaid(session.id, payload, true);
      if (res && !res.ok) {
        toast.error(res.message || "Failed to record settlement.");
        return;
      }

      toast.success(
        `Settled ${formatCurrency(netTotal)} for ${tableName} (${paymentMethod.toUpperCase()})!`
      );

      const settledData = {
        ...session,
        ...(res?.data || {}),
        subtotal,
        discount: calculatedDiscount,
        gst: calculatedGst,
        total: netTotal,
        paymentMethod,
        paymentRef,
        paymentNote,
        customerMobile,
        customerName,
        paidAt: new Date().toISOString(),
        closedAt: new Date().toISOString(),
        status: "completed",
        paymentStatus: "successful",
      };

      onSettled(settledData, shouldPrint);
      onClose();
    } catch (err) {
      console.error(err);
      toast.error(err.message || "Failed to complete settlement.");
    } finally {
      setIsSubmitting(false);
    }
  };

  // Restaurant UPI ID for QR code preview
  const upiId = profile?.paymentSettings?.upiId || profile?.upiId || "";
  const restaurantName = profile?.name || "Restaurant";
  const upiPayString = `upi://pay?pa=${encodeURIComponent(upiId)}&pn=${encodeURIComponent(restaurantName)}&am=${netTotal}&cu=INR`;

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
          {unresolved.length > 0 && (
            <div className="bg-amber-500/10 border border-amber-500/30 rounded-xl p-3.5 flex items-center justify-between gap-3 text-xs">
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
                {itemsList.map((item, i) => (
                  <div key={i} className="flex items-center justify-between text-xs">
                    <div className="flex items-center gap-2 truncate pr-2">
                      <span className="w-5 h-5 rounded bg-surface border border-theme text-center font-bold text-[11px] text-theme flex items-center justify-center shrink-0">
                        {item.quantity}
                      </span>
                      <span className="text-theme font-medium truncate">{item.name}</span>
                    </div>
                    <span className="text-theme font-semibold shrink-0">
                      {formatCurrency(item.total)}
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
              <div className="bg-surface border border-theme rounded-2xl p-3.5 space-y-2.5">
                <span className="text-xs font-semibold text-secondary uppercase tracking-wider block">
                  Customer Information
                </span>
                <div className="space-y-2">
                  <div className="relative">
                    <Phone size={14} className="absolute left-3 top-3 text-secondary" />
                    <input
                      type="tel"
                      placeholder="Customer Phone (e.g. 9876543210)"
                      value={customerMobile}
                      onChange={(e) => setCustomerMobile(e.target.value)}
                      className="w-full pl-9 pr-3 py-2 text-xs rounded-xl bg-theme border border-theme text-theme focus:outline-none focus:ring-1 focus:ring-primary"
                    />
                  </div>
                  <div className="relative">
                    <User size={14} className="absolute left-3 top-3 text-secondary" />
                    <input
                      type="text"
                      placeholder="Customer Name (optional)"
                      value={customerName}
                      onChange={(e) => setCustomerName(e.target.value)}
                      className="w-full pl-9 pr-3 py-2 text-xs rounded-xl bg-theme border border-theme text-theme focus:outline-none focus:ring-1 focus:ring-primary"
                    />
                  </div>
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
                  {DISCOUNT_PRESETS.map((p) => (
                    <button
                      key={p.label}
                      type="button"
                      onClick={() => {
                        setDiscountType(p.value > 0 ? "percent" : "none");
                        setDiscountVal(p.value);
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
                      setDiscountType("flat");
                      setDiscountVal(50);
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

                {discountType === "flat" && (
                  <div className="flex items-center gap-2 pt-1">
                    <span className="text-xs text-secondary">₹ Amount:</span>
                    <input
                      type="number"
                      min="0"
                      max={subtotal}
                      value={discountVal || ""}
                      onChange={(e) => setDiscountVal(parseFloat(e.target.value) || 0)}
                      className="w-24 px-2.5 py-1 text-xs rounded-lg bg-theme border border-theme text-theme focus:outline-none focus:ring-1 focus:ring-primary"
                    />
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
            <div className="grid grid-cols-4 gap-2">
              {[
                { id: "cash", label: "Cash", icon: Banknote },
                { id: "upi", label: "UPI / QR", icon: Smartphone },
                { id: "card", label: "Card POS", icon: CreditCard },
                { id: "other", label: "Split / Other", icon: Layers },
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
                    <label className="text-[11px] font-medium text-secondary block mb-1">
                      Cash Received from Customer (₹)
                    </label>
                    <input
                      type="number"
                      placeholder={`e.g. ${netTotal}`}
                      value={cashTendered}
                      onChange={(e) => setCashTendered(e.target.value)}
                      className="w-full px-3 py-2 text-sm font-bold text-theme rounded-xl bg-surface border border-theme focus:outline-none focus:ring-2 focus:ring-primary"
                    />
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
                        : `Pending: ${formatCurrency(netTotal - numericTendered)}`}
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
                      UPI QR Code Settlement
                    </span>
                    <p className="text-xs text-secondary leading-relaxed">
                      Customer can scan the QR code via Google Pay, PhonePe, Paytm or any UPI app.
                    </p>
                    {upiId ? (
                      <p className="text-xs text-indigo-600 dark:text-indigo-400 font-mono font-semibold">
                        VPA: {upiId}
                      </p>
                    ) : (
                      <p className="text-[11px] text-amber-600">
                        * Configure restaurant UPI ID in Settings to show dynamic QR
                      </p>
                    )}
                  </div>
                  <div className="text-center shrink-0">
                    <div className="text-xs font-bold text-theme mb-1">Payable Amount</div>
                    <div className="text-xl font-bold text-indigo-600 dark:text-indigo-400 font-mono">
                      {formatCurrency(netTotal)}
                    </div>
                  </div>
                </div>

                <div>
                  <label className="text-[11px] font-medium text-secondary block mb-1">
                    UTR / Transaction Reference (Optional)
                  </label>
                  <input
                    type="text"
                    placeholder="e.g. 329182910245"
                    value={paymentRef}
                    onChange={(e) => setPaymentRef(e.target.value)}
                    className="w-full px-3 py-2 text-xs rounded-xl bg-surface border border-theme text-theme focus:outline-none focus:ring-1 focus:ring-primary"
                  />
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
                    <label className="text-[11px] font-medium text-secondary block mb-1">
                      POS Machine Approval Code / Slip No
                    </label>
                    <input
                      type="text"
                      placeholder="e.g. TXN-84920"
                      value={paymentRef}
                      onChange={(e) => setPaymentRef(e.target.value)}
                      className="w-full px-3 py-2 text-xs rounded-xl bg-surface border border-theme text-theme focus:outline-none focus:ring-1 focus:ring-primary"
                    />
                  </div>
                  <div>
                    <label className="text-[11px] font-medium text-secondary block mb-1">
                      Card Type / Notes
                    </label>
                    <input
                      type="text"
                      placeholder="e.g. Visa Platinum (last 4: 4821)"
                      value={paymentNote}
                      onChange={(e) => setPaymentNote(e.target.value)}
                      className="w-full px-3 py-2 text-xs rounded-xl bg-surface border border-theme text-theme focus:outline-none focus:ring-1 focus:ring-primary"
                    />
                  </div>
                </div>
              </div>
            )}

            {/* Dynamic Tab Body: SPLIT / OTHER */}
            {paymentMethod === "other" && (
              <div className="pt-2 space-y-3 bg-zinc-500/5 border border-zinc-500/20 rounded-xl p-4">
                <label className="text-[11px] font-medium text-secondary block mb-1">
                  Settlement Details / Split Note
                </label>
                <textarea
                  rows={2}
                  placeholder="e.g. ₹500 Cash + ₹450 GPay paid by guest"
                  value={paymentNote}
                  onChange={(e) => setPaymentNote(e.target.value)}
                  className="w-full px-3 py-2 text-xs rounded-xl bg-surface border border-theme text-theme focus:outline-none focus:ring-1 focus:ring-primary resize-none"
                />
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
                <span>Discount Applied:</span>
                <span>-{formatCurrency(calculatedDiscount)}</span>
              </div>
            )}
            {isGstEnabled && calculatedGst > 0 && (
              <div className="flex justify-between text-xs text-secondary">
                <span>GST ({gstRate}% {chargeType}):</span>
                <span className="font-medium text-theme">{formatCurrency(calculatedGst)}</span>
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
            onClick={onClose}
            className="px-4 py-2.5 rounded-xl text-xs font-semibold text-secondary hover:text-theme hover:bg-theme transition-colors cursor-pointer"
          >
            Cancel
          </button>
          <div className="flex items-center gap-2">
            <button
              type="button"
              disabled={isSubmitting}
              onClick={() => handleConfirmSettlement(false)}
              className="px-4 py-2.5 rounded-xl border border-theme bg-surface hover:bg-theme text-theme text-xs font-semibold transition-colors cursor-pointer disabled:opacity-50"
            >
              {isSubmitting ? "Settling..." : "Settle Only"}
            </button>
            <button
              type="button"
              disabled={isSubmitting}
              onClick={() => handleConfirmSettlement(true)}
              className="inline-flex items-center gap-2 px-5 py-2.5 rounded-xl bg-primary text-white text-xs font-semibold hover:bg-[var(--color-primary-hover,#e03131)] transition-colors cursor-pointer shadow-sm disabled:opacity-50"
            >
              <Printer size={16} />
              <span>{isSubmitting ? "Settling..." : `Settle & Print Slip (${formatCurrency(netTotal)})`}</span>
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
