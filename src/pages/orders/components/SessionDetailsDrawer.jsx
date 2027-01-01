import { X, Clock, CheckCircle, DollarSign, FileText, Users } from "lucide-react";
import { useOrdersStore } from "../../../store/ordersStore";
import { formatCurrency } from "../utils/orderUtils";
import { billLines } from "../utils/billing";

export default function SessionDetailsDrawer({ session: opened, onClose, onMarkPayment, onCloseSession }) {
  const { sessions, getTableName, getOrdersBySession } = useOrdersStore();
  // The live copy, so new orders show while this is open
  const session = sessions.find((s) => s.id === opened.id) || opened;
  const sessionOrders = getOrdersBySession(session.id);

  const items = billLines(sessionOrders);

  const handleMarkPaymentClick = () => {
    onMarkPayment?.();
  };

  const handleCloseSessionClick = () => {
    onCloseSession?.();
  };

  return (
    <div className="fixed inset-0 z-50 flex justify-end">
      <div className="absolute inset-0 bg-black/50" onClick={onClose} />
      <div className="relative bg-surface w-full max-w-md h-full flex flex-col shadow-2xl">
        <div className="flex items-center justify-between px-6 py-4 border-b border-theme">
          <div>
            <h2 className="text-lg font-semibold text-theme">{getTableName(session.tableId)}</h2>
            <p className="text-sm text-secondary">{session.sessionNumber}</p>
          </div>
          <button onClick={onClose} className="p-1 text-secondary hover:text-theme rounded">
            <X size={20} />
          </button>
        </div>

        <div className="flex-1 overflow-y-auto p-6 space-y-6">
          {/* Session Status */}
          <div className="flex items-center gap-2">
            <span className={`text-xs px-2 py-1 rounded-full font-medium ${
              session.status === "active" ? "bg-green-100 text-green-700" : "bg-gray-100 text-gray-500"
            }`}>
              {session.status === "active" ? "Active Session" : "Completed"}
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
                {new Date(session.startedAt).toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" })}
              </p>
            </div>
            <div className="bg-primary-light/20 rounded-lg p-3">
              <div className="flex items-center gap-2 text-secondary mb-1">
                <FileText size={14} />
                <span className="text-xs">Orders</span>
              </div>
              <p className="text-sm font-medium text-theme">{session.orderIds.length}</p>
            </div>
          </div>

          {/* Orders in Session */}
          <div className="space-y-3">
            <h3 className="font-medium text-theme flex items-center gap-2">
              <Users size={16} /> Orders in this session
            </h3>
            <div className="space-y-2">
              {sessionOrders.map((order) => (
                <div key={order.id} className="flex justify-between items-center p-3 bg-primary-light/10 rounded-lg">
                  <div>
                    <p className="text-sm font-medium text-theme">{order.orderNumber}</p>
                    <p className="text-xs text-secondary">
                      {order.customer?.mobile || "Customer"}
                    </p>
                  </div>
                  <p className="font-medium text-theme">{formatCurrency(order.total)}</p>
                </div>
              ))}
              <div className="flex justify-between pt-2 border-t border-theme">
                <span className="font-medium text-theme">Session Total</span>
                <span className="font-bold text-theme">{formatCurrency(session.total)}</span>
              </div>
            </div>
          </div>

          {/* Consolidated Bill */}
          <div className="space-y-3">
            <h3 className="font-medium text-theme flex items-center gap-2">
              <DollarSign size={16} /> Consolidated Bill
            </h3>
            <div className="border border-theme rounded-lg overflow-hidden">
              <div className="max-h-48 overflow-y-auto">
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
              </div>
            </div>
          </div>

          {/* Payment Status */}
          <div className="space-y-3">
            <div className="flex justify-between items-center">
              <span className="text-sm text-secondary">Payment</span>
              <span className={`text-xs px-2 py-1 rounded-full font-medium ${
                session.paymentStatus === "pending" ? "bg-yellow-100 text-yellow-700" : "bg-green-100 text-green-700"
              }`}>
                {session.paymentStatus === "pending" ? "Payment Pending" : "Payment Successful"}
              </span>
            </div>
          </div>
        </div>

        <div className="px-6 py-4 border-t border-theme space-y-2">
          {session.paymentStatus === "pending" ? (
            <button
              onClick={handleMarkPaymentClick}
              className="w-full py-2.5 bg-green-600 hover:bg-green-700 text-white rounded-lg font-medium transition-colors flex items-center justify-center gap-2"
            >
              <CheckCircle size={16} /> Mark as Paid
            </button>
          ) : (
            <button
              onClick={handleCloseSessionClick}
              className="w-full py-2.5 bg-primary hover:bg-primary-light text-white rounded-lg font-medium transition-colors flex items-center justify-center gap-2"
            >
              <CheckCircle size={16} /> Close Session
            </button>
          )}
          <button
            onClick={onClose}
            className="w-full py-2.5 border border-theme text-theme rounded-lg font-medium hover:bg-primary-light/20 transition-colors"
          >
            Close
          </button>
        </div>
      </div>
    </div>
  );
}