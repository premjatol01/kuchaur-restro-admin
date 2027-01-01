import { format } from "date-fns";
import { MONTHS, STATUS_LABELS, getReasonLabel } from "../constants";
import { billPayments, billRefunds, methodLabel, moneyMoves, paidOn, paymentStatusLabel, refundedTotal, round2, sumMoves } from "./billing";
import { itemLabel, getActiveQty, getCancelledAmount, getGrossAmount, isItemCancelled } from "./orderUtils";

const HEADER_FILL = "FFD9480F"; // brand primary (#d9480f)
const CURRENCY_FORMAT = '"₹"#,##0.00';

const joinUnique = (values) => [...new Set(values.filter(Boolean))].join("; ");

// Turns store data into plain rows. Kept separate from the workbook code so
// the numbers can be checked without loading the Excel library.
// Orders are picked by the day they were placed, bills by the day the money moved (`inPeriod`).
export function buildExportData({ orders, sessions, getTableName, inPeriod = () => true }) {
  const sessionById = new Map(sessions.map((s) => [s.id, s]));
  const sorted = [...orders].sort((a, b) => new Date(a.createdAt) - new Date(b.createdAt));

  const orderColumns = [
    { header: "Order #", key: "orderNumber", width: 12 },
    { header: "Date", key: "date", width: 13 },
    { header: "Time", key: "time", width: 11 },
    { header: "Table", key: "table", width: 11 },
    { header: "Session", key: "session", width: 12 },
    { header: "Source", key: "source", width: 11 },
    { header: "Customer Mobile", key: "mobile", width: 18 },
    { header: "Items (billed)", key: "items", width: 46 },
    { header: "Units Billed", key: "units", width: 13 },
    { header: "Gross Amount", key: "gross", width: 14, money: true },
    { header: "Cancelled Amount", key: "cancelled", width: 17, money: true },
    { header: "Discount", key: "discount", width: 11, money: true },
    { header: "Net Amount", key: "net", width: 13, money: true },
    { header: "Order Status", key: "status", width: 15 },
    { header: "Payment", key: "payment", width: 11 },
    { header: "Bill no.", key: "billNumber", width: 18 },
    { header: "Paid On", key: "paidOn", width: 19 },
    { header: "Cancelled Items", key: "cancelledItems", width: 34 },
    { header: "Cancellation Reason", key: "reason", width: 30 },
    { header: "Cancellation Comment", key: "comment", width: 34 },
  ];

  const itemColumns = [
    { header: "Order #", key: "orderNumber", width: 12 },
    { header: "Date", key: "date", width: 13 },
    { header: "Table", key: "table", width: 11 },
    { header: "Item", key: "item", width: 24 },
    { header: "Unit Price", key: "price", width: 12, money: true },
    { header: "Qty Ordered", key: "ordered", width: 13 },
    { header: "Qty Cancelled", key: "cancelledQty", width: 15 },
    { header: "Qty Billed", key: "billed", width: 12 },
    { header: "Billed Amount", key: "amount", width: 14, money: true },
    { header: "Item Status", key: "status", width: 15 },
    { header: "Cancellation Reason", key: "reason", width: 30 },
  ];

  const orderRows = [];
  const itemRows = [];

  sorted.forEach((order) => {
    const createdAt = new Date(order.createdAt);
    const session = sessionById.get(order.sessionId);
    const cancellations = order.cancellations || [];
    const date = format(createdAt, "yyyy-MM-dd");
    const table = getTableName(order.tableId);

    orderRows.push({
      orderNumber: order.orderNumber,
      date,
      time: format(createdAt, "hh:mm a"),
      table,
      session: session?.sessionNumber || "",
      source: order.source === "manual" ? "Manual" : "QR Menu",
      mobile: order.customer?.mobile || "",
      items: order.items
        .filter((item) => !isItemCancelled(item))
        .map((item) => `${itemLabel(item)} × ${getActiveQty(item)}`)
        .join(", "),
      units: order.items.reduce((sum, item) => sum + getActiveQty(item), 0),
      gross: getGrossAmount(order),
      cancelled: getCancelledAmount(order),
      discount: order.discount || 0,
      net: order.total,
      status: STATUS_LABELS[order.status] || order.status,
      payment: paymentStatusLabel(session),
      billNumber: session?.billNumber || "",
      paidOn: session?.paidAt ? format(new Date(session.paidAt), "yyyy-MM-dd hh:mm a") : "",
      cancelledItems: cancellations
        .flatMap((entry) => (entry.items || []).map((i) => `${itemLabel(i)} × ${i.quantity}`))
        .join(", "),
      reason: joinUnique([
        order.cancelReason ? getReasonLabel(order.cancelReason) : null,
        ...cancellations.map((entry) => getReasonLabel(entry.reason))
      ]),
      comment: joinUnique([
        order.cancelComment,
        ...cancellations.map((entry) => entry.comment)
      ]),
    });

    order.items.forEach((item) => {
      const cancelledQty = item.cancelledQty || 0;
      const billed = getActiveQty(item);
      const reasons = cancellations
        .filter((entry) => (entry.items || []).some((i) => String(i.itemId) === String(item.id)))
        .map((entry) => getReasonLabel(entry.reason));

      itemRows.push({
        orderNumber: order.orderNumber,
        date,
        table,
        item: itemLabel(item),
        price: item.price,
        ordered: item.quantity,
        cancelledQty,
        billed,
        amount: item.price * billed,
        status: STATUS_LABELS[item.status] || item.status,
        reason: joinUnique(reasons),
      });
    });
  });

  // Summary
  const sum = (fn) => sorted.reduce((total, order) => total + fn(order), 0);
  const count = (fn) => sorted.filter(fn).length;
  const moves = moneyMoves(sessions).filter((m) => inPeriod(m.at));
  const money = sumMoves(moves);
  const unpaid = sessions.filter((s) => s.paymentStatus === "unpaid" && s.closedAt && inPeriod(new Date(s.closedAt).getTime()));
  const sessionIds = new Set(sorted.map((order) => order.sessionId));

  const billRows = [...new Set(moves.map((m) => m.session))]
    .sort((a, b) => new Date(paidOn(a)) - new Date(paidOn(b)))
    .map((s) => {
      const pays = billPayments(s);
      const refunds = billRefunds(s);
      return {
        billNumber: s.billNumber || "",
        session: s.sessionNumber || "",
        paidOn: format(new Date(paidOn(s)), "yyyy-MM-dd hh:mm a"),
        table: s.bill?.tableName || getTableName(s.tableId),
        customer: s.customerName || "",
        mobile: s.customerMobile || "",
        offer: s.offerDiscount > 0 ? s.appliedOffer?.name || "" : "",
        subtotal: s.subtotal || 0,
        discount: s.discount || 0,
        taxable: s.bill?.taxableValue ?? null,
        rate: s.bill?.rate ?? null,
        cgst: s.bill?.cgst ?? round2((s.gst || 0) / 2),
        sgst: s.bill?.sgst ?? round2((s.gst || 0) / 2),
        roundOff: s.roundOff || 0,
        total: s.total || 0,
        payment: pays.map((p) => (pays.length > 1 ? `${methodLabel(p.method)} ${p.amount}` : methodLabel(p.method))).join(" + "),
        ref: pays.map((p) => p.ref).filter(Boolean).join(" + "),
        refunded: refundedTotal(s),
        refundedGst: round2(refunds.reduce((t, x) => t + (x.gst || 0), 0)),
        refundedOn: refunds.map((x) => format(new Date(x.at), "yyyy-MM-dd")).join("; "),
        creditNotes: refunds.map((x) => x.creditNote).filter(Boolean).join("; "),
      };
    });
  const billColumns = [
    { header: "Bill no.", key: "billNumber", width: 18 },
    { header: "Session", key: "session", width: 12 },
    { header: "Paid On", key: "paidOn", width: 19 },
    { header: "Table", key: "table", width: 11 },
    { header: "Customer", key: "customer", width: 20 },
    { header: "Mobile", key: "mobile", width: 14 },
    { header: "Offer", key: "offer", width: 20 },
    { header: "Subtotal", key: "subtotal", width: 13, money: true },
    { header: "Discount", key: "discount", width: 12, money: true },
    { header: "Taxable Value", key: "taxable", width: 14, money: true },
    { header: "GST %", key: "rate", width: 8 },
    { header: "CGST", key: "cgst", width: 11, money: true },
    { header: "SGST", key: "sgst", width: 11, money: true },
    { header: "Round Off", key: "roundOff", width: 11, money: true },
    { header: "Bill Total", key: "total", width: 13, money: true },
    { header: "Payment", key: "payment", width: 24 },
    { header: "Payment Ref", key: "ref", width: 20 },
    { header: "Refunded", key: "refunded", width: 12, money: true },
    { header: "GST in Refund", key: "refundedGst", width: 14, money: true },
    { header: "Refunded On", key: "refundedOn", width: 14 },
    { header: "Credit Notes", key: "creditNotes", width: 18 },
  ];

  const summary = [
    ["Total orders", sorted.length],
    ["Served", count((o) => o.status === "served")],
    ["Still open (Pending / Under Process)", count((o) => o.status === "pending" || o.status === "processing")],
    ["Fully cancelled", count((o) => o.status === "cancelled")],
    ["Partially cancelled", count((o) => o.status !== "cancelled" && getCancelledAmount(o) > 0)],
    ["Table sessions", sessionIds.size],
    ["Gross order value", sum(getGrossAmount), true],
    ["Cancelled / removed", sum(getCancelledAmount), true],
    ["Net order value, before offers and GST", sum((o) => o.total), true],
    ["Bills paid", money.bills],
    ["Offers and discounts on paid bills", money.discount, true],
    ["GST on paid bills, less refunds", money.gst, true],
    ["Refunds", money.refunds, true],
    ["Net collected", money.net, true],
    ...Object.entries(money.byMethod).map(([method, row]) => [`   ${methodLabel(method)}`, row.amount, true]),
    ["Closed without payment", round2(unpaid.reduce((t, s) => t + (s.total || 0), 0)), true],
  ];

  return { summary, billColumns, billRows, orderColumns, orderRows, itemColumns, itemRows };
}

function addTable(workbook, name, columns, rows) {
  const sheet = workbook.addWorksheet(name, { views: [{ state: "frozen", ySplit: 1 }] });
  sheet.columns = columns.map(({ header, key, width }) => ({ header, key, width }));
  rows.forEach((row) => sheet.addRow(row));

  const header = sheet.getRow(1);
  header.font = { bold: true, color: { argb: "FFFFFFFF" } };
  header.fill = { type: "pattern", pattern: "solid", fgColor: { argb: HEADER_FILL } };
  header.alignment = { vertical: "middle", wrapText: true };
  header.height = 22;

  columns.forEach((column, index) => {
    if (column.money) sheet.getColumn(index + 1).numFmt = CURRENCY_FORMAT;
  });
  sheet.autoFilter = { from: { row: 1, column: 1 }, to: { row: 1, column: columns.length } };
}

function download(buffer, filename) {
  const blob = new Blob([buffer], {
    type: "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet",
  });
  const url = URL.createObjectURL(blob);
  const link = document.createElement("a");
  link.href = url;
  link.download = filename;
  document.body.appendChild(link);
  link.click();
  link.remove();
  URL.revokeObjectURL(url);
}

// Builds and downloads "orders-YYYY-MM.xlsx" with four sheets:
// Summary, Bills (one row per paid bill), Orders (one row per order) and Order Items (one row per item).
// `month` is 0-based (0 = January).
export async function exportOrdersToExcel({ orders, sessions, getTableName, month, year }) {
  const inPeriod = (time) => {
    const date = new Date(time);
    return date.getFullYear() === year && (month === "all" || date.getMonth() === month);
  };
  const data = buildExportData({ orders, sessions, getTableName, inPeriod });

  // Loaded on demand so the Excel library isn't part of the main bundle.
  const { default: ExcelJS } = await import("exceljs");
  const workbook = new ExcelJS.Workbook();
  workbook.creator = "Restaurant Admin";
  workbook.created = new Date();

  const isAllMonths = month === "all";
  const periodLabel = isAllMonths ? `Full Year ${year}` : `${MONTHS[month]} ${year}`;

  const summarySheet = workbook.addWorksheet("Summary");
  summarySheet.columns = [{ width: 38 }, { width: 18 }];
  const title = summarySheet.addRow([`Orders report – ${periodLabel}`]);
  title.font = { bold: true, size: 14 };
  summarySheet.addRow([]);
  data.summary.forEach(([label, value, isMoney]) => {
    const row = summarySheet.addRow([label, value]);
    row.getCell(2).alignment = { horizontal: "right" };
    if (isMoney) row.getCell(2).numFmt = CURRENCY_FORMAT;
  });

  addTable(workbook, "Bills", data.billColumns, data.billRows);
  addTable(workbook, "Orders", data.orderColumns, data.orderRows);
  addTable(workbook, "Order Items", data.itemColumns, data.itemRows);

  const buffer = await workbook.xlsx.writeBuffer();
  const filename = isAllMonths
    ? `orders-${year}-full-year.xlsx`
    : `orders-${year}-${String(Number(month) + 1).padStart(2, "0")}.xlsx`;
  download(buffer, filename);
}
