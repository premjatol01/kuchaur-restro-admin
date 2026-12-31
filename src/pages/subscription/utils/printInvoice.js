import { formatDate } from "./dateUtils";
import { formatCurrency } from "./subscriptionUtils";

const el = (doc, tag, text, className) => {
  const node = doc.createElement(tag);
  if (text) node.textContent = text;
  if (className) node.className = className;
  return node;
};

const CSS = `
  body{font:14px/1.5 system-ui,sans-serif;color:#1c1917;max-width:640px;margin:40px auto;padding:0 24px}
  h1{font-size:20px;font-weight:500;margin:0 0 4px} p{margin:0} .muted{color:#57534e}
  .parties{display:grid;grid-template-columns:1fr 1fr;gap:24px;margin:24px 0}
  table{width:100%;border-collapse:collapse} td{padding:8px 0;border-top:1px solid #e7e5e4}
  td:last-child{text-align:right;font-variant-numeric:tabular-nums} .total td{font-weight:600}
`;

function party(doc, title, p = {}) {
  const box = el(doc, "div");
  box.append(el(doc, "p", title, "muted"));
  [p.name, p.contact, p.address, p.phone, p.email, p.gstin && `GSTIN ${p.gstin}`]
    .filter(Boolean)
    .forEach((line) => box.append(el(doc, "p", line)));
  return box;
}

/** Prints one invoice from a hidden frame, so pop-up blockers don't get in the way. */
export function printInvoice(invoice) {
  const frame = document.createElement("iframe");
  frame.style.display = "none";
  document.body.append(frame);
  const doc = frame.contentDocument;
  doc.title = `Invoice ${invoice.number}`;
  doc.head.append(el(doc, "style", CSS));

  const state = { paid: `Paid on ${formatDate(invoice.paidAt)}`, issued: "Not paid yet", void: "Cancelled" }[invoice.status];
  const parties = el(doc, "div", "", "parties");
  parties.append(party(doc, "From", invoice.seller), party(doc, "To", invoice.buyer));

  const table = el(doc, "table");
  const row = (label, amount, className) => {
    const tr = el(doc, "tr", "", className);
    tr.append(el(doc, "td", label), el(doc, "td", amount));
    table.append(tr);
  };
  invoice.lines.forEach((line) => row(line.label, formatCurrency(line.amount)));
  if (invoice.discount > 0) row("Discount", `-${formatCurrency(invoice.discount)}`);
  if (invoice.tax > 0) row(`GST ${invoice.taxRate}%`, formatCurrency(invoice.tax));
  row("Total", formatCurrency(invoice.total), "total");

  doc.body.append(
    el(doc, "h1", `Invoice ${invoice.number}`),
    el(doc, "p", `Issued ${formatDate(invoice.issuedAt || invoice.createdAt)}. ${state}`, "muted"),
    parties,
    table
  );
  // The page title becomes the suggested PDF name
  const pageTitle = document.title;
  document.title = doc.title.replaceAll("/", "-");
  frame.contentWindow.focus();
  frame.contentWindow.print();
  document.title = pageTitle;
  setTimeout(() => frame.remove(), 60000);
}
