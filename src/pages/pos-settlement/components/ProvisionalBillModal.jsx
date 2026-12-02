import React, { useRef } from "react";
import { 
  Printer, 
  X, 
  FileText, 
  QrCode,
  Download
} from "lucide-react";
import { useProfileStore } from "../../../store/profileStore";
import { useOrdersStore } from "../../../store/ordersStore";
import { 
  formatCurrency, 
  formatTime, 
  getSessionOrders, 
  getActiveQty, 
  getSessionSubtotal 
} from "../../orders/utils/orderUtils";

export default function ProvisionalBillModal({ session, isOpen, onClose }) {
  const profile = useProfileStore((state) => state.profile);
  const orders = useOrdersStore((state) => state.orders);
  const getTableName = useOrdersStore((state) => state.getTableName);
  const slipRef = useRef(null);

  if (!isOpen || !session) return null;

  const tableName = getTableName(session.tableId);
  const sessionOrders = getSessionOrders(session, orders);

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
  const rawSubtotal = itemsList.reduce((sum, i) => sum + i.total, 0);
  const subtotal = session.subtotal ?? rawSubtotal;
  const discount = session.discount ?? 0;

  const isGstEnabled = Boolean(profile?.gstSettings?.enabled);
  const gstRate = Number(profile?.gstSettings?.percentage ?? 5);
  const chargeType = profile?.gstSettings?.chargeType || "exclusive";

  let calculatedGst = 0;
  let totalPayable = 0;
  if (isGstEnabled && gstRate > 0) {
    if (chargeType === "inclusive") {
      calculatedGst = Math.round(Math.max(0, subtotal - discount) * (gstRate / (100 + gstRate)));
      totalPayable = Math.max(0, subtotal - discount);
    } else {
      calculatedGst = Math.round(Math.max(0, subtotal - discount) * (gstRate / 100));
      totalPayable = Math.max(0, subtotal - discount + calculatedGst);
    }
  } else {
    calculatedGst = 0;
    totalPayable = Math.max(0, subtotal - discount);
  }

  const now = new Date();
  const formattedDate = now.toLocaleDateString("en-IN", {
    day: "2-digit",
    month: "short",
    year: "numeric",
  });
  const formattedTime = now.toLocaleTimeString("en-IN", {
    hour: "2-digit",
    minute: "2-digit",
    hour12: true,
  });

  const restaurantName = profile?.name || "Restaurant";
  const restaurantAddress = profile?.address?.line1 
    ? `${profile.address.line1}, ${profile.address.city || ""}`
    : profile?.address?.city || "";
  const restaurantPhone = profile?.contact?.primaryPhone || profile?.admin?.phone || "";

  const handlePrint = () => {
    window.print();
  };

  return (
    <div className="fixed inset-0 z-50 bg-black/60 backdrop-blur-xs flex items-center justify-center p-4 overflow-y-auto animate-in fade-in duration-150">
      <div className="relative w-full max-w-md bg-surface rounded-2xl shadow-2xl border border-theme overflow-hidden flex flex-col my-auto max-h-[90vh]">
        {/* Modal Top Header (Screen only) */}
        <div className="px-5 py-4 border-b border-theme flex items-center justify-between bg-surface print:hidden">
          <div className="flex items-center gap-2.5">
            <div className="w-8 h-8 rounded-lg bg-amber-500/10 text-amber-600 dark:text-amber-400 flex items-center justify-center">
              <FileText size={18} />
            </div>
            <div>
              <h3 className="text-sm font-bold text-theme">Provisional Bill / Estimate</h3>
              <p className="text-xs text-secondary">{tableName} • {session.sessionNumber}</p>
            </div>
          </div>
          <button
            onClick={onClose}
            className="p-1.5 text-secondary hover:text-theme rounded-lg hover:bg-theme cursor-pointer"
          >
            <X size={18} />
          </button>
        </div>

        {/* Printable Thermal Receipt Slip */}
        <div className="p-6 overflow-y-auto flex-1 bg-white text-zinc-900 font-mono text-xs select-text">
          <div ref={slipRef} className="max-w-[320px] mx-auto space-y-3">
            {/* Header */}
            <div className="text-center space-y-1 pb-3 border-b border-dashed border-zinc-400">
              <h2 className="text-base font-bold uppercase tracking-wider">{restaurantName}</h2>
              {restaurantAddress && <p className="text-[11px] text-zinc-600">{restaurantAddress}</p>}
              {restaurantPhone && <p className="text-[11px] text-zinc-600">Ph: {restaurantPhone}</p>}
              <div className="pt-1.5">
                <span className="inline-block px-2 py-0.5 rounded bg-amber-100 text-amber-800 font-sans font-bold text-[10px] tracking-wide uppercase border border-amber-300">
                  ESTIMATE / PROVISIONAL BILL
                </span>
                <p className="text-[9px] text-zinc-500 mt-0.5 italic">Not a tax invoice • Payment pending</p>
              </div>
            </div>

            {/* Meta */}
            <div className="space-y-0.5 text-[11px] py-1 border-b border-dashed border-zinc-400">
              <div className="flex justify-between">
                <span>Table: <strong className="font-bold">{tableName}</strong></span>
                <span>Session: {session.sessionNumber}</span>
              </div>
              <div className="flex justify-between">
                <span>Date: {formattedDate}</span>
                <span>Time: {formattedTime}</span>
              </div>
              {session.customerMobile && (
                <div className="flex justify-between">
                  <span>Customer:</span>
                  <span>+91 {session.customerMobile}</span>
                </div>
              )}
            </div>

            {/* Items Table */}
            <div className="py-1">
              <div className="flex justify-between font-bold border-b border-zinc-400 pb-1 mb-1.5 text-[11px]">
                <span className="w-1/2">ITEM</span>
                <span className="w-1/6 text-center">QTY</span>
                <span className="w-1/6 text-right">RATE</span>
                <span className="w-1/6 text-right">AMT</span>
              </div>
              <div className="space-y-1.5">
                {itemsList.map((item, idx) => (
                  <div key={idx} className="flex justify-between text-[11px] leading-tight">
                    <span className="w-1/2 font-sans font-medium truncate pr-1">{item.name}</span>
                    <span className="w-1/6 text-center">{item.quantity}</span>
                    <span className="w-1/6 text-right">₹{item.price}</span>
                    <span className="w-1/6 text-right font-medium">₹{item.total}</span>
                  </div>
                ))}
              </div>
            </div>

            {/* Financials */}
            <div className="pt-2 border-t border-dashed border-zinc-400 space-y-1 text-[11px]">
              <div className="flex justify-between">
                <span>Subtotal:</span>
                <span>{formatCurrency(subtotal)}</span>
              </div>
              {discount > 0 && (
                <div className="flex justify-between text-emerald-700">
                  <span>Discount:</span>
                  <span>-{formatCurrency(discount)}</span>
                </div>
              )}
              {isGstEnabled && calculatedGst > 0 && (
                <div className="flex justify-between text-zinc-700">
                  <span>GST ({gstRate}% {chargeType}):</span>
                  <span>{formatCurrency(calculatedGst)}</span>
                </div>
              )}
              <div className="flex justify-between text-sm font-bold pt-1.5 border-t border-zinc-900">
                <span>TOTAL PAYABLE:</span>
                <span>{formatCurrency(totalPayable)}</span>
              </div>
            </div>

            {/* Footer */}
            <div className="text-center pt-3 border-t border-dashed border-zinc-400 text-[10px] text-zinc-600 space-y-1">
              <p>Please pay at the cashier counter or request server.</p>
              <p className="font-semibold text-zinc-800">*** THANK YOU FOR DINING WITH US ***</p>
            </div>
          </div>
        </div>

        {/* Modal Actions (Screen only) */}
        <div className="p-4 border-t border-theme bg-surface flex items-center justify-end gap-2.5 print:hidden">
          <button
            onClick={onClose}
            className="px-4 py-2 rounded-xl text-xs font-semibold text-secondary hover:text-theme hover:bg-theme transition-colors cursor-pointer"
          >
            Close
          </button>
          <button
            onClick={handlePrint}
            className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-primary text-white text-xs font-semibold hover:bg-[var(--color-primary-hover,#e03131)] transition-colors cursor-pointer shadow-xs"
          >
            <Printer size={15} />
            Print Estimate Slip
          </button>
        </div>
      </div>
    </div>
  );
}
