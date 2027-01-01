import { useEffect } from "react";
import { connectAdminSocket } from "../services/socket";
import { useOrdersStore } from "../store/ordersStore";
import { useProfileStore } from "../store/profileStore";
import { useTablesQRStore } from "../store/tablesQRStore";

/** Keeps orders, sessions and tables up to date while Orders, Floor map or POS is open. */
export function useLiveOrders() {
  useEffect(() => {
    let mounted = true;
    let stop = null;
    let timer = null;

    // One action sends several events, so they are answered with one reload.
    const reload = () => {
      clearTimeout(timer);
      timer = setTimeout(() => {
        useOrdersStore.getState().fetchData();
        useTablesQRStore.getState().fetchData(true);
      }, 150);
    };

    const start = async () => {
      let restaurantId = useProfileStore.getState().profile?._id;
      if (!restaurantId) {
        await useProfileStore.getState().fetchProfile();
        restaurantId = useProfileStore.getState().profile?._id;
      }
      if (!mounted) return;
      stop = connectAdminSocket(restaurantId, {
        onOrderCreated: reload,
        onOrderUpdated: reload,
        onOrderStatusUpdated: reload,
        onSessionUpdated: reload,
        onSessionCompleted: reload,
        onLiveReady: reload,
      });
    };
    start();

    return () => {
      mounted = false;
      clearTimeout(timer);
      stop?.();
    };
  }, []);
}
