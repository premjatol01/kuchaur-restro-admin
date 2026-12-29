import { io } from "socket.io-client";
import { getBackendOrigin } from "../utils/network";

const SOCKET_URL = getBackendOrigin();

let socket = null;
const notificationListeners = new Set();
const eventListeners = {
  "order:created": new Set(),
  "order:updated": new Set(),
  "order:status_updated": new Set(),
  "session:updated": new Set(),
  "session:completed": new Set(),
  "inquiry:created": new Set(),
};

const CALLBACK_EVENT_MAP = {
  onOrderCreated: "order:created",
  onOrderUpdated: "order:updated",
  onOrderStatusUpdated: "order:status_updated",
  onSessionUpdated: "session:updated",
  onSessionCompleted: "session:completed",
  onInquiryCreated: "inquiry:created",
};

function attachCoreDispatchers(sock) {
  sock.on("notification:new", (payload) => {
    notificationListeners.forEach((cb) => {
      try {
        cb(payload);
      } catch (err) {
        console.error("Notification listener error:", err);
      }
    });
  });

  Object.entries(eventListeners).forEach(([eventName, listeners]) => {
    sock.on(eventName, (payload) => {
      listeners.forEach((cb) => {
        try {
          cb(payload);
        } catch (err) {
          console.error(`Socket listener error (${eventName}):`, err);
        }
      });
    });
  });
}

/**
 * Connects to the Socket.io server, joins the restaurant room, and optionally
 * binds scoped page event callbacks. Returns an unsubscribe cleanup function
 * for any callbacks registered in this call.
 */
export function connectAdminSocket(restaurantId, callbacks = {}) {
  if (!socket) {
    socket = io(SOCKET_URL, {
      transports: ["websocket", "polling"],
      withCredentials: true,
      reconnection: true,
      reconnectionAttempts: 10,
      reconnectionDelay: 2000,
    });

    socket.on("connect", () => {
      if (restaurantId) {
        socket.emit("join_restaurant", restaurantId);
      }
    });

    attachCoreDispatchers(socket);
  }

  if (socket.connected && restaurantId) {
    socket.emit("join_restaurant", restaurantId);
  }

  const registered = [];

  Object.entries(CALLBACK_EVENT_MAP).forEach(([cbKey, eventName]) => {
    const fn = callbacks[cbKey];
    if (typeof fn === "function") {
      eventListeners[eventName].add(fn);
      registered.push(() => eventListeners[eventName].delete(fn));
    }
  });

  if (typeof callbacks.onNotification === "function") {
    notificationListeners.add(callbacks.onNotification);
    registered.push(() => notificationListeners.delete(callbacks.onNotification));
  }

  return () => {
    registered.forEach((unsub) => unsub());
  };
}

/**
 * Subscribes a listener for real-time notifications and returns an unsubscribe cleanup function.
 * Safe to call before or after connectAdminSocket().
 */
export function onNewNotification(callback) {
  if (typeof callback !== "function") return () => {};
  notificationListeners.add(callback);
  return () => {
    notificationListeners.delete(callback);
  };
}

/**
 * Disconnects the socket when admin logs out or unmounts.
 */
export function disconnectAdminSocket() {
  notificationListeners.clear();
  Object.values(eventListeners).forEach((set) => set.clear());
  if (socket) {
    socket.disconnect();
    socket = null;
  }
}

/**
 * Returns current socket instance.
 */
export function getAdminSocket() {
  return socket;
}
