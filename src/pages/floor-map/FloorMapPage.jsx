import { useEffect } from "react";
import FloorMapTab from "../tables-qr/components/FloorMapTab";
import { useTablesQRStore } from "../../store/tablesQRStore";
import { useOrdersStore } from "../../store/ordersStore";
import { connectAdminSocket } from "../../services/socket";
import { useProfileStore } from "../../store/profileStore";

export default function FloorMapPage() {
  const { fetchData, loading, loaded, error } = useTablesQRStore();

  useEffect(() => {
    fetchData();
    useOrdersStore.getState().fetchData();
  }, [fetchData]);

  useEffect(() => {
    let isMounted = true;
    let cleanupSocket = null;
    const setupSocket = async () => {
      let rId = useProfileStore.getState().profile?._id;
      if (!rId) {
        await useProfileStore.getState().fetchProfile();
        rId = useProfileStore.getState().profile?._id;
      }
      if (!isMounted) return;

      cleanupSocket = connectAdminSocket(rId, {
        onSessionUpdated: () => {
          useTablesQRStore.getState().fetchData(true);
          useOrdersStore.getState().fetchData();
        },
        onSessionCompleted: () => {
          useTablesQRStore.getState().fetchData(true);
          useOrdersStore.getState().fetchData();
        },
        onOrderCreated: () => {
          useTablesQRStore.getState().fetchData(true);
          useOrdersStore.getState().fetchData();
        },
        onOrderUpdated: () => {
          useTablesQRStore.getState().fetchData(true);
          useOrdersStore.getState().fetchData();
        },
      });
    };

    setupSocket();

    return () => {
      isMounted = false;
      if (cleanupSocket) cleanupSocket();
    };
  }, []);

  if (loading && !loaded) {
    return (
      <div className="flex-1 flex flex-col items-center justify-center p-6 sm:p-12 text-center min-h-[calc(100dvh-8.25rem)] lg:h-[calc(100dvh-8.25rem)]">
        <div className="inline-block w-7 h-7 border-2 border-primary border-t-transparent rounded-full animate-spin mb-3" />
        <p className="text-sm text-secondary">Loading floor map...</p>
      </div>
    );
  }

  if (error && !loaded) {
    return (
      <div className="p-5 rounded-2xl bg-surface border border-theme text-[#dc2626] text-sm flex items-center justify-between gap-4">
        <span className="font-medium">{error}</span>
        <button
          type="button"
          onClick={() => fetchData(true, true)}
          className="px-3.5 py-1.5 rounded-lg bg-[#dc2626] hover:bg-[#b91c1c] text-white text-xs font-medium shrink-0 cursor-pointer transition-colors"
        >
          Retry
        </button>
      </div>
    );
  }

  return (
    <div className="flex flex-col min-h-[calc(100dvh-8.25rem)] lg:h-[calc(100dvh-8.25rem)]">
      <FloorMapTab />
    </div>
  );
}
