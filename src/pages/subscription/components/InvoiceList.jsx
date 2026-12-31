import { useState } from "react";
import { FileText, Printer } from "lucide-react";
import Button from "../../../components/ui/Button";
import Modal from "../../../components/ui/Modal";
import { formatDate } from "../utils/dateUtils";
import { formatCurrency } from "../utils/subscriptionUtils";
import { printInvoice } from "../utils/printInvoice";

const STATUS = {
  paid: ["Paid", "text-[#16a34a]"],
  issued: ["Not paid", "text-[#c27803]"],
  void: ["Cancelled", "text-secondary"],
};

const titleOf = (invoice) => invoice.order?.packageName || invoice.lines?.[0]?.label || "Invoice";

function Row({ label, children, strong }) {
  return (
    <div className={`flex justify-between gap-4 text-sm ${strong ? "font-medium text-theme pt-2 border-t border-theme-faded" : "text-secondary"}`}>
      <span>{label}</span>
      <span className="font-mono-tabular">{children}</span>
    </div>
  );
}

export default function InvoiceList({ invoices, onPay }) {
  const [open, setOpen] = useState(null);

  if (invoices.length === 0) {
    return (
      <div className="px-4 sm:px-6 py-10">
        <FileText size={20} strokeWidth={1.5} className="text-muted mb-2" />
        <h4 className="text-sm font-medium text-theme">No invoices yet</h4>
        <p className="text-xs text-secondary mt-1">Every plan you buy gets an invoice here</p>
      </div>
    );
  }

  return (
    <>
      <ul className="divide-y divide-theme-faded">
        {invoices.map((invoice) => {
          const [label, color] = STATUS[invoice.status];
          return (
            <li key={invoice._id} className="px-4 sm:px-6 py-3 flex flex-wrap items-center gap-x-6 gap-y-2">
              <div className="flex-1 min-w-[180px]">
                <p className="text-sm font-medium text-theme truncate">{titleOf(invoice)}</p>
                <p className="text-xs text-secondary font-mono-tabular">
                  {invoice.number} · {formatDate(invoice.issuedAt || invoice.createdAt)}
                </p>
              </div>
              <div className="sm:w-28">
                <p className="text-sm font-medium font-mono-tabular text-theme">{formatCurrency(invoice.total)}</p>
                <p className={`text-xs ${color}`}>{label}</p>
              </div>
              <div className="flex gap-2 ml-auto">
                <Button size="sm" variant="secondary" onClick={() => setOpen(invoice)}>View</Button>
                {invoice.status === "issued" && (
                  <Button size="sm" onClick={() => onPay(invoice)}>Pay</Button>
                )}
              </div>
            </li>
          );
        })}
      </ul>

      <Modal isOpen={Boolean(open)} onClose={() => setOpen(null)} title={open ? `Invoice ${open.number}` : ""}>
        {open && (
          <div className="space-y-4">
            <p className="text-sm text-secondary">
              Issued {formatDate(open.issuedAt || open.createdAt)}
              {open.paidAt ? `, paid ${formatDate(open.paidAt)}` : open.status === "issued" && open.dueAt ? `, due ${formatDate(open.dueAt)}` : ""}
            </p>
            <div className="space-y-2">
              {open.lines.map((line, i) => (
                <Row key={i} label={line.label}>{formatCurrency(line.amount)}</Row>
              ))}
              {open.discount > 0 && <Row label="Discount">-{formatCurrency(open.discount)}</Row>}
              {open.tax > 0 && <Row label={`GST ${open.taxRate}%`}>{formatCurrency(open.tax)}</Row>}
              <Row label="Total" strong>{formatCurrency(open.total)}</Row>
            </div>
            <Button variant="secondary" onClick={() => printInvoice(open)}>
              <Printer size={15} strokeWidth={1.5} />
              <span>Print or save as PDF</span>
            </Button>
          </div>
        )}
      </Modal>
    </>
  );
}
