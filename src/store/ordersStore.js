import { create } from "zustand";
import { toast } from "sonner";
import { clear404Cache } from "../api/client";
import { ordersApi } from "../api/orders.api";
import { useTablesQRStore } from "./tablesQRStore";
import { formatTableName } from "../utils/formatTableName";
import { TABLE_NAMES } from "../pages/orders/data/ordersData";
import {
  getSessionOrders,
  isItemCancellable,
  isItemCancelled,
  recalcOrder,
} from "../pages/orders/utils/orderUtils";

const EDITABLE_STATUSES = ["pending", "processing", "served"];

// Normalizers
const normOrder = (order) => {
  if (!order) return order;
  const { _id, ...rest } = order;
  const id = _id?.toString?.() || _id || rest.id;
  const tableId =
    typeof rest.tableId === "object"
      ? rest.tableId?._id?.toString?.() || rest.tableId?.tableId || rest.tableId
      : rest.tableId;
  const sessionId =
    typeof rest.sessionId === "object"
      ? rest.sessionId?._id?.toString?.() || rest.sessionId?.id || rest.sessionId
      : rest.sessionId;
  const items = (rest.items || []).map((item) => {
    const itemId = item._id?.toString?.() || item._id || item.id;
    return { ...item, id: itemId };
  });
  return { ...rest, id, _id: id, tableId, sessionId, items };
};

const normSession = (session) => {
  if (!session) return session;
  const { _id, ...rest } = session;
  const id = _id?.toString?.() || _id || rest.id;
  const tableId =
    typeof rest.tableId === "object"
      ? rest.tableId?._id?.toString?.() || rest.tableId?.tableId || rest.tableId
      : rest.tableId;
  const rawOrders = (rest.orderIds || []).filter((o) => typeof o === "object" && o !== null);
  const orderIds = (rest.orderIds || []).map((o) =>
    typeof o === "object" ? o._id?.toString?.() || o.id : o
  );
  return {
    ...rest,
    id,
    _id: id,
    tableId,
    section: typeof session.tableId === "object" ? session.tableId?.section || "" : "",
    orderIds,
    orders: rawOrders.map(normOrder),
  };
};

// The server adds up every table bill (offer, GST, round off). The screens only show it.
const withTotals = (session) => ({
  ...session,
  subtotal: session.subtotal ?? 0,
  discount: session.discount ?? 0,
  gst: session.gst ?? 0,
  total: session.total ?? 0,
});

const errorText = (err, fallback) => err?.response?.data?.message || err?.message || fallback;

let refetchQueued = false;

// Applies `fn` to a single order and re-derives its totals / status.
const mapOrder = (orders, orderId, fn) =>
  orders.map((order) => (order.id === orderId ? recalcOrder(fn(order)) : order));

export const useOrdersStore = create((set, get) => {
  // Runs a change on the server, then reloads. A refusal is shown to the staff, not swallowed.
  const change = async (request, fallback) => {
    try {
      await request();
      return { ok: true };
    } catch (err) {
      const message = errorText(err, fallback);
      toast.error(message);
      return { ok: false, message };
    } finally {
      await get().fetchData();
    }
  };

  // Same, for the bill windows, which show the message themselves.
  const billAction = async (request, fallback) => {
    try {
      const res = await request();
      await get().fetchData();
      return { ok: true, data: normSession(res.data?.data) };
    } catch (err) {
      const reply = err?.response?.data;
      await get().fetchData();
      return { ok: false, reason: reply?.reason || "error", message: errorText(err, fallback), data: reply?.data };
    }
  };

  return {
  orders: [],
  sessions: [],
  completedSessions: [],
  loading: false,
  loaded: false,
  error: null,

  // -------------------------------------------------------------------------
  // Fetching live data from API
  // -------------------------------------------------------------------------
  fetchData: async (retry = false) => {
    // An update that arrives while loading must not be lost
    if (get().loading) {
      refetchQueued = true;
      return;
    }
    if (retry) {
      clear404Cache("/orders");
    }
    set({ loading: true, error: null });
    try {
      const [ordersRes, sessionsRes] = await Promise.all([
        ordersApi.getOrders(),
        ordersApi.getSessions(),
      ]);
      const allOrders = (ordersRes.data?.data || []).map(normOrder);
      const allSessions = (sessionsRes.data?.data || []).map(normSession);

      const activeSessions = allSessions.filter((s) => s.status === "active");
      const completedSessions = allSessions.filter((s) => s.status === "completed");

      set({
        orders: allOrders,
        sessions: activeSessions.map(withTotals),
        completedSessions,
        loading: false,
        loaded: true,
        error: null,
      });
    } catch (err) {
      console.error("Failed to fetch orders/sessions:", err);
      set({
        loading: false,
        error: errorText(err, "Failed to load orders data."),
      });
    }
    if (refetchQueued) {
      refetchQueued = false;
      await get().fetchData();
    }
  },

  // -------------------------------------------------------------------------
  // Creating orders (QR menu + manual orders from the admin)
  // -------------------------------------------------------------------------
  addOrder: async (orderPayload) => {
    try {
      const res = await ordersApi.createManualOrder(orderPayload);
      await get().fetchData();
      return { ok: true, data: res.data?.data };
    } catch (err) {
      console.error("Failed to create manual order:", err);
      return { ok: false, error: err.response?.data?.message || err.message };
    }
  },

  // -------------------------------------------------------------------------
  // Status updates (manual, by the restaurant admin)
  // -------------------------------------------------------------------------

  // Moves every item that is still on the order to `status`.
  updateOrderStatus: async (orderId, status) => {
    if (!EDITABLE_STATUSES.includes(status)) return { ok: false };
    set((state) => ({
      orders: mapOrder(state.orders, orderId, (order) => ({
        ...order,
        items: order.items.map((item) => (isItemCancelled(item) ? item : { ...item, status })),
      })),
    }));
    return change(() => ordersApi.updateOrderStatus(orderId, status), "Failed to update the order.");
  },

  // Changes a single item; the order status follows from its items.
  updateItemStatus: async (orderId, itemId, status) => {
    if (!EDITABLE_STATUSES.includes(status)) return { ok: false };
    set((state) => ({
      orders: mapOrder(state.orders, orderId, (order) => ({
        ...order,
        items: order.items.map((item) =>
          item.id === itemId && !isItemCancelled(item) ? { ...item, status } : item
        ),
      })),
    }));
    return change(() => ordersApi.updateItemStatus(orderId, itemId, status), "Failed to update the item.");
  },

  // Marks everything still open in a session as served.
  serveAllInSession: (sessionId) =>
    change(() => ordersApi.serveAllInSession(sessionId), "Failed to mark the items as delivered."),

  // -------------------------------------------------------------------------
  // Cancellation
  // -------------------------------------------------------------------------
  cancelOrderItems: (orderId, selections, meta) =>
    change(() => ordersApi.cancelOrderItems(orderId, { selections, ...meta }), "Failed to cancel."),

  cancelOrder: async (orderId, meta) => {
    const order = get().orders.find((o) => o.id === orderId);
    if (!order) return { ok: false };
    const selections = order.items
      .filter(isItemCancellable)
      .map((item) => ({ itemId: item.id, quantity: item.quantity - (item.cancelledQty || 0) }));
    return get().cancelOrderItems(orderId, selections, meta);
  },

  removeItem: async (orderId, itemId, meta) => {
    const order = get().orders.find((o) => o.id === orderId);
    const item = order?.items.find((i) => i.id === itemId);
    if (!item || !isItemCancellable(item)) return { ok: false };
    return get().cancelOrderItems(
      orderId,
      [{ itemId: item.id, quantity: item.quantity - (item.cancelledQty || 0) }],
      meta
    );
  },

  // -------------------------------------------------------------------------
  // Payment & Billing
  // -------------------------------------------------------------------------
  requestBill: (sessionId) => billAction(() => ordersApi.requestBill(sessionId), "Failed to request the bill."),

  // `payment`: { paymentMethod | payments, markDelivered, expectedTotal, discount?, ... }
  markSessionPaid: (sessionId, payment) =>
    billAction(() => ordersApi.markSessionPaid(sessionId, payment), "Failed to record the payment."),

  endSession: (sessionId, reason) =>
    billAction(() => ordersApi.endSession(sessionId, reason), "Failed to end the session."),

  refundSession: (sessionId, body) =>
    billAction(() => ordersApi.refundSession(sessionId, body), "Failed to record the refund."),

  correctPayment: (sessionId, body) =>
    billAction(() => ordersApi.correctPayment(sessionId, body), "Failed to change the payment."),

  // -------------------------------------------------------------------------
  // Selectors / helpers
  // -------------------------------------------------------------------------
  getOrdersBySession: (sessionId) => {
    const { sessions, completedSessions, orders } = get();
    const sidStr = String(sessionId || "");
    const session =
      sessions.find((s) => String(s.id || s._id) === sidStr) ||
      completedSessions.find((s) => String(s.id || s._id) === sidStr);
    return session ? getSessionOrders(session, orders) : [];
  },

  getTableName: (tableId) => {
    if (!tableId) return "Unknown Table";
    let raw = "";
    if (typeof tableId === "object") {
      raw =
        tableId.tableNo ||
        tableId.tableId ||
        (tableId.number ? `Table ${tableId.number}` : "Table");
    } else {
      const tables = useTablesQRStore.getState().tables || [];
      const found = tables.find(
        (t) =>
          String(t.id) === String(tableId) ||
          String(t._id) === String(tableId) ||
          String(t.tableId) === String(tableId)
      );
      if (found) {
        raw =
          found.tableNo ||
          found.tableId ||
          (found.number ? `Table ${found.number}` : String(tableId));
      } else {
        raw = TABLE_NAMES[tableId] || String(tableId);
      }
    }
    return formatTableName(raw);
  },
  };
});
