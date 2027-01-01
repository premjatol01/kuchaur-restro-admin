import { useState } from "react";
import { X, Clock, CheckCircle, DollarSign, FileText, Users, Receipt } from "lucide-react";
import { useOrdersStore } from "../../../store/ordersStore";
import BillModal from "../modals/BillModal";
import { formatCurrency } from "../utils/orderUtils";
import { billLines, billPayments, billRefunds, isPaid, methodLabel, paymentStatusLabel } from "../utils/billing";

const when = (iso) =>
  iso ? new Date(iso).toLocaleString("en-IN", { day: "2-digit", month: "short", hour: "2-digit", minute: "2-digit", hour12: true }) : "—";

export default function CompletedSessionDetails({ session, onClose }) {
  const [showSlip, setShowSlip] = useState(false);
  const { getTableName, getOrdersBySession } = useOrdersStore();
  const sessionOrders =
    (session.orders && session.orders.length > 0 ? session.orders : null) ||
    (Array.isArray(session.orderIds) && session.orderIds.length > 0 && typeof session.orderIds[0] === "object" ? session.orderIds : null) ||
    getOrdersBySession(session.id || session._id) ||
    [];

  const items = billLines(sessionOrders);

  return (
    <div className="fixed inset-0 z-50 flex justify-end">
      <div className="absolute inset-0 bg-black/50" onClick={onClose} />
      <div className="relative bg-surface w-full max-w-md h-full flex flex-col shadow-2xl">
        <div className="flex items-center justify-between px-6 py-4 border-b border-theme">
          <div>
            <h2 className="text-lg font-semibold text-theme">{session.sessionNumber}</h2>
            <p className="text-sm text-secondary">{getTableName(session.tableId)}</p>
          </div>
          <button onClick={onClose} className="p-1 text-secondary hover:text-theme rounded">
            <X size={20} />
          </button>
        </div>

        <div className="flex-1 overflow-y-auto p-6 space-y-6">
          {/* Session Status */}
          <div className="flex items-center gap-2">
            <span className="text-xs px-2 py-1 rounded-full font-medium bg-green-100 text-green-700">
              Completed
            </span>
            <span className={`text-xs px-2 py-1 rounded-full font-medium ${
              session.paymentStatus === "successful" ? "bg-green-100 text-green-700" : "bg-gray-100 text-gray-500"
            }`}>
              {paymentStatusLabel(session)}
            </span>
          </div>

          {/* Session Info */}
          <div className="grid grid-cols-2 gap-4">
            <div className="bg-primary-light/20 rounded-lg p-3">
              <div className="flex items-center gap-2 text-secondary mb-1">
                <Clock size={14} />
                <span className="text-xs">Started</span>
              </div>
              <p className="text-sm font-medium text-theme">
                {when(session.startedAt)}
              </p>
            </div>
            <div className="bg-primary-light/20 rounded-lg p-3">
              <div className="flex items-center gap-2 text-secondary mb-1">
                <Clock size={14} />
                <span className="text-xs">Closed</span>
              </div>
              <p className="text-sm font-medium text-theme">
                {when(session.closedAt)}
              </p>
            </div>
            <div className="bg-primary-light/20 rounded-lg p-3">
              <div className="flex items-center gap-2 text-secondary mb-1">
                <FileText size={14} />
                <span className="text-xs">Orders</span>
              </div>
              <p className="text-sm font-medium text-theme">{session.orderIds.length}</p>
            </div>
            <div className="bg-primary-light/20 rounded-lg p-3">
              <div className="flex items-center gap-2 text-secondary mb-1">
                <DollarSign size={14} />
                <span className="text-xs">Total</span>
              </div>
              <p className="text-sm font-medium text-theme">{formatCurrency(session.total)}</p>
            </div>
          </div>

          {/* Orders in Session */}
          <div className="space-y-3">
            <h3 className="font-medium text-theme flex items-center gap-2">
              <Users size={16} /> Orders
            </h3>
            <div className="space-y-2">
              {sessionOrders.length === 0 ? (
                <div className="p-3 bg-primary-light/10 rounded-lg text-xs text-secondary text-center">
                  No order records linked to this session.
                </div>
              ) : (
                sessionOrders.map((order) => (
                  <div key={order.id || order._id} className="flex justify-between items-center p-3 bg-primary-light/10 rounded-lg">
                    <div>
                      <p className="text-sm font-medium text-theme">{order.orderNumber || "Order"}</p>
                      <p className="text-xs text-secondary">
                        {order.source === "manual" ? "Manual Order" : order.customer?.mobile || "Customer"}
                      </p>
                    </div>
                    <p className="font-medium text-theme">{formatCurrency(order.total)}</p>
                  </div>
                ))
              )}
              <div className="flex justify-between pt-2 border-t border-theme">
                <span className="font-medium text-theme">Session Total</span>
                <span className="font-bold text-theme">{formatCurrency(session.total)}</span>
              </div>
            </div>
          </div>

          {/* Consolidated Bill */}
          <div className="space-y-3">
            <h3 className="font-medium text-theme flex items-center gap-2">
              <DollarSign size={16} /> Bill Summary
            </h3>
            <div className="border border-theme rounded-lg overflow-hidden">
              <div className="max-h-48 overflow-y-auto">
                {items.length === 0 ? (
                  <div className="p-3 text-xs text-secondary text-center">
                    No item breakdown available.
                  </div>
                ) : (
                  <table className="w-full text-sm">
                    <tbody>
                      {items.map((item) => (
                        <tr key={item.key} className="border-b border-theme last:border-0">
                          <td className="px-3 py-2 text-theme">{item.name}</td>
                          <td className="px-3 py-2 text-center text-secondary">{item.quantity}</td>
                          <td className="px-3 py-2 text-right text-theme">{formatCurrency(item.amount)}</td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                )}
              </div>
              <div className="px-3 py-2 bg-primary-light/20 border-t border-theme space-y-1">
                <div className="flex justify-between text-xs text-secondary">
                  <span>Items Subtotal</span>
                  <span>{formatCurrency(session.subtotal ?? session.total)}</span>
                </div>
                {Number(session.gst) > 0 && (
                  <div className="flex justify-between text-xs text-secondary">
                    <span>GST (Taxes)</span>
                    <span>{formatCurrency(session.gst)}</span>
                  </div>
                )}
                {session.discount > 0 && (
                  <div className="flex justify-between text-xs text-green-600">
                    <span>{session.offerDiscount > 0 ? `Offer: ${session.appliedOffer?.name || ""}` : "Discount"}</span>
                    <span>−{formatCurrency(session.discount)}</span>
                  </div>
                )}
                {Boolean(session.roundOff) && (
                  <div className="flex justify-between text-xs text-secondary">
                    <span>Round off</span>
                    <span>{formatCurrency(session.roundOff)}</span>
                  </div>
                )}
                <div className="flex justify-between font-bold pt-1 border-t border-theme/40">
                  <span className="text-theme">Total</span>
                  <span className="text-theme">{formatCurrency(session.total)}</span>
                </div>
                {billPayments(session).map((p, i) => (
                  <div key={i} className="flex justify-between text-xs text-secondary">
                    <span>Paid by {methodLabel(p.method)}{p.ref ? ` (${p.ref})` : ""}</span>
                    <span>{formatCurrency(p.amount)}</span>
                  </div>
                ))}
                {billRefunds(session).map((p, i) => (
                  <div key={i} className="flex justify-between text-xs text-red-500">
                    <span>Refund, {when(p.at)}: {p.reason}</span>
                    <span>-{formatCurrency(p.amount)}</span>
                  </div>
                ))}
                {session.paymentStatus === "unpaid" && session.closeReason && (
                  <p className="text-xs text-red-500">Closed without payment: {session.closeReason}</p>
                )}
              </div>
            </div>
          </div>
        </div>

        <div className="px-6 py-4 border-t border-theme flex flex-col gap-2">
          {isPaid(session) && (
          <button
            type="button"
            onClick={() => setShowSlip(true)}
            className="w-full py-2.5 bg-primary text-white rounded-lg font-medium hover:bg-primary-dark transition-colors flex items-center justify-center gap-2 cursor-pointer shadow-xs"
          >
            <Receipt size={16} /> View bill
          </button>
          )}
          <button
            type="button"
            onClick={onClose}
            className="w-full py-2.5 border border-theme text-theme rounded-lg font-medium hover:bg-primary-light/20 transition-colors cursor-pointer"
          >
            Close
          </button>
        </div>
      </div>

      {showSlip && <BillModal session={session} onClose={() => setShowSlip(false)} />}
    </div>
  );
}
