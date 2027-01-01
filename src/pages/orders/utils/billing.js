// Money helpers for table bills. No React, no store access.
// The server works out every bill. These copies are only for showing a bill before it is paid and
// for adding up reports; computeBill must stay the same as services/tableBill.js in the backend.
import { getActiveQty, itemLabel } from "./orderUtils";

export const round2 = (n) => Math.round((Number(n) + Number.EPSILON) * 100) / 100;

const COMPOSITION = "composition";

export function taxRules(gstSettings = {}) {
  const composition = gstSettings?.scheme === COMPOSITION;
  const rate = gstSettings?.enabled && !composition ? Number(gstSettings.percentage) || 0 : 0;
  return { rate, composition, chargeType: gstSettings?.chargeType === "inclusive" ? "inclusive" : "exclusive" };
}

export function computeBill({ subtotal, discount = 0, gstSettings }) {
  const { rate, chargeType } = taxRules(gstSettings);
  const gross = round2(Math.max(0, subtotal));
  const off = round2(Math.min(gross, Math.max(0, discount)));
  const net = round2(gross - off);
  const half = chargeType === "inclusive" ? round2((net * rate) / (100 + rate) / 2) : round2((net * rate) / 200);
  const gst = round2(half * 2);
  const taxableValue = chargeType === "inclusive" ? round2(net - gst) : net;
  const exact = round2(taxableValue + gst);
  const total = Math.round(exact);
  return { subtotal: gross, discount: off, taxableValue, rate, chargeType, cgst: half, sgst: half, gst, roundOff: round2(total - exact), total };
}

// Same dish, portion and price on several orders becomes one line.
export function billLines(orders = []) {
  const lines = new Map();
  orders.forEach((order) => {
    (order.items || []).forEach((item) => {
      const quantity = getActiveQty(item);
      if (quantity <= 0) return;
      const key = `${item.menuItemId || item.name}|${item.variantName || ""}|${item.price}`;
      const line = lines.get(key) || { key, name: itemLabel(item), price: item.price, quantity: 0, amount: 0 };
      line.quantity += quantity;
      line.amount = round2(line.price * line.quantity);
      lines.set(key, line);
    });
  });
  return [...lines.values()];
}

export const isPaid = (session) => session?.paymentStatus === "successful";

export function paymentStatusLabel(session) {
  if (!session) return "—";
  if (session.status !== "completed") return "Pending";
  return { successful: "Paid", unpaid: "Unpaid", not_required: "No bill" }[session.paymentStatus] || "Pending";
}

const METHOD_LABELS = { cash: "Cash", upi: "UPI", card: "Card", online: "Online", other: "Other", split: "Split" };
export const methodLabel = (method) => METHOD_LABELS[method] || (method ? String(method) : "Cash");

export const paidOn = (session) => session.paidAt || session.closedAt || session.updatedAt;

// Payments on a paid bill. Bills from before split payments have one method on the session.
export function billPayments(session) {
  if (!isPaid(session)) return [];
  const rows = (session.payments || []).filter((p) => p.kind === "payment");
  if (rows.length) return rows;
  return [{ method: session.paymentMethod || "cash", amount: session.total || 0, ref: session.paymentRef }];
}

export const billRefunds = (session) => (session?.payments || []).filter((p) => p.kind === "refund");
export const refundedTotal = (session) => round2(billRefunds(session).reduce((sum, r) => sum + (r.amount || 0), 0));

// One row per payment or refund, dated when the money moved. A refund counts on the day it was given.
export function moneyMoves(sessions = []) {
  return sessions.filter(isPaid).flatMap((session) => [
    ...billPayments(session).map((p, i) => ({
      session,
      at: new Date(paidOn(session)).getTime(),
      method: p.method || "other",
      amount: p.amount || 0,
      refund: 0,
      bill: i === 0 ? 1 : 0,
      subtotal: i === 0 ? session.subtotal ?? session.total ?? 0 : 0,
      discount: i === 0 ? session.discount || 0 : 0,
      gst: i === 0 ? session.gst || 0 : 0,
    })),
    ...billRefunds(session).map((r) => ({
      session,
      at: new Date(r.at).getTime(),
      method: r.method || "other",
      amount: -r.amount,
      refund: r.amount,
      bill: 0,
      subtotal: 0,
      discount: 0,
      gst: -(r.gst || 0),
    })),
  ]);
}

export function sumMoves(moves) {
  const add = (key) => round2(moves.reduce((sum, m) => sum + m[key], 0));
  const byMethod = {};
  moves.forEach((m) => {
    const row = byMethod[m.method] || { amount: 0, count: 0 };
    byMethod[m.method] = { amount: round2(row.amount + m.amount), count: row.count + (m.refund ? 0 : 1) };
  });
  return {
    bills: add("bill"),
    subtotal: add("subtotal"),
    discount: add("discount"),
    gst: add("gst"),
    refunds: add("refund"),
    net: add("amount"),
    byMethod,
  };
}

export const startOfToday = () => new Date().setHours(0, 0, 0, 0);

/** What the slip prints: the bill saved when it was paid, or an estimate while the table is open. */
export function slipData({ session, orders, profile, tableName }) {
  const payments = billPayments(session);
  const refunds = billRefunds(session);
  const shared = { sessionNumber: session.sessionNumber, payments, refunds };

  if (session.bill?.lines?.length) {
    const { bill } = session;
    return {
      ...bill,
      ...shared,
      lines: bill.lines.map((line) => ({ ...line, name: itemLabel(line) })),
    };
  }

  const address = profile?.detailedAddress || {};
  const parts = [address.line1, address.area, address.city, address.state, address.pincode].filter(Boolean);
  const rules = taxRules(profile?.gstSettings);
  const paid = isPaid(session);
  const gst = session.gst || 0;
  const net = round2((session.subtotal || 0) - (session.discount || 0));
  const title = paid ? "Bill" : session.status === "completed" ? "Bill (not paid)" : "Estimate";
  return {
    ...shared,
    title,
    number: null,
    estimate: !paid,
    issuedAt: paidOn(session) || new Date().toISOString(),
    seller: {
      name: profile?.name || "Restaurant",
      address: parts.length ? parts.join(", ") : profile?.address?.fullAddress || "",
      phone: profile?.contact?.primaryPhone || "",
      gstin: "",
    },
    customer: { name: session.customerName, mobile: session.customerMobile },
    tableName,
    lines: billLines(orders),
    offerName: session.offerDiscount > 0 ? session.appliedOffer?.name : null,
    subtotal: session.subtotal || 0,
    discount: session.discount || 0,
    // The rate of an old bill was not saved, so only its amount is shown
    rate: paid ? null : rules.rate,
    chargeType: rules.chargeType,
    cgst: round2(gst / 2),
    sgst: round2(gst / 2),
    gst,
    taxableValue: paid ? null : rules.chargeType === "inclusive" ? round2(net - gst) : net,
    roundOff: session.roundOff || 0,
    total: session.total || 0,
  };
}
