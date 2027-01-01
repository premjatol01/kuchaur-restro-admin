import { useRef } from "react";
import { Copy, Printer, Share2 } from "lucide-react";
import { toast } from "sonner";
import { useOrdersStore } from "../../../store/ordersStore";
import { useProfileStore } from "../../../store/profileStore";
import { printElement } from "../../../utils/printElement";
import BillSlip from "../components/BillSlip";
import { btn } from "../constants";
import { methodLabel, slipData } from "../utils/billing";
import { formatCurrency, getSessionOrders } from "../utils/orderUtils";
import ModalShell from "./ModalShell";

// 80 mm thermal roll. Other printers use their own paper with the slip at the top.
const PRINT_CSS = "@page{size:80mm auto;margin:3mm}body{margin:0;background:#fff}";

/** The one bill window: estimate for an open table, saved bill for a closed one. */
export default function BillModal({ session, onClose }) {
  const profile = useProfileStore((state) => state.profile);
  const orders = useOrdersStore((state) => state.orders);
  const getTableName = useOrdersStore((state) => state.getTableName);
  const slipRef = useRef(null);

  const bill = slipData({
    session,
    orders: getSessionOrders(session, orders),
    profile,
    tableName: getTableName(session.tableId),
  });
  const mobile = String(session.customerMobile || "").replace(/\D/g, "").slice(-10);
  const paidBy = bill.payments.map((p) => methodLabel(p.method)).join(" + ");
  const summary = [
    `${bill.seller.name}: ${bill.title}${bill.number ? ` ${bill.number}` : ""}`,
    `Table: ${bill.tableName}`,
    `Total: ${formatCurrency(bill.total)}${paidBy ? `, paid by ${paidBy}` : ""}`,
  ].join("\n");

  const copy = async () => {
    try {
      await navigator.clipboard.writeText(summary);
      toast.success("Bill summary copied.");
    } catch {
      toast.error("Could not copy. Please allow clipboard access.");
    }
  };

  return (
    <ModalShell
      title={bill.title}
      subtitle={`${bill.tableName} · ${bill.number || session.sessionNumber}`}
      onClose={onClose}
      footer={
        <>
          <button type="button" onClick={copy} className={btn("secondary", "lg")}>
            <Copy size={16} /> Copy
          </button>
          {mobile.length === 10 && (
            <a
              href={`https://wa.me/91${mobile}?text=${encodeURIComponent(summary)}`}
              target="_blank"
              rel="noreferrer"
              className={btn("secondary", "lg")}
            >
              <Share2 size={16} /> WhatsApp
            </a>
          )}
          <button
            type="button"
            onClick={() => printElement(slipRef.current, { title: `${bill.title} ${bill.number || session.sessionNumber}`, css: PRINT_CSS })}
            className={btn("primary", "lg")}
          >
            <Printer size={16} /> Print
          </button>
        </>
      }
    >
      <div className="rounded-xl border border-theme overflow-hidden bg-white">
        <BillSlip bill={bill} slipRef={slipRef} />
      </div>
    </ModalShell>
  );
}
