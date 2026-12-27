import { io } from "socket.io-client";

let socket = null;

import { getBackendOrigin } from "../utils/network";

const SOCKET_URL = getBackendOrigin();

/**
 * Connects to the Socket.io server and joins the restaurant's room.
 * @param {string} restaurantId - The MongoDB _id of the logged-in restaurant.
 * @param {object} callbacks - Event handlers: { onOrderCreated, onOrderUpdated, onSessionUpdated, onSessionCompleted }
 */
export function connectAdminSocket(restaurantId, callbacks = {}) {
  if (socket && socket.connected) {
    if (restaurantId) {
      socket.emit("join_restaurant", restaurantId);
    }
    return socket;
  }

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

  if (callbacks.onOrderCreated) {
    socket.on("order:created", callbacks.onOrderCreated);
  }

  if (callbacks.onOrderUpdated) {
    socket.on("order:updated", callbacks.onOrderUpdated);
  }

  if (callbacks.onSessionUpdated) {
    socket.on("session:updated", callbacks.onSessionUpdated);
  }

  if (callbacks.onSessionCompleted) {
    socket.on("session:completed", callbacks.onSessionCompleted);
  }

  if (callbacks.onNotification) {
    socket.on("notification:new", callbacks.onNotification);
  }

  return socket;
}

/**
 * Registers or updates a listener for real-time notifications.
 */
export function onNewNotification(callback) {
  if (!socket) return;
  socket.off("notification:new", callback);
  socket.on("notification:new", callback);
}

/**
 * Disconnects the socket when admin logs out or unmounts.
 */
export function disconnectAdminSocket() {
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
