import { useState, useEffect } from "react";
import TablesTab from "./components/TablesTab";
import FloorMapTab from "./components/FloorMapTab";
import { useTablesQRStore } from "../../store/tablesQRStore";
import { useOrdersStore } from "../../store/ordersStore";
import { connectAdminSocket, disconnectAdminSocket } from "../../services/socket";
import { useProfileStore } from "../../store/profileStore";

export default function TablesAndQRPage() {
  const [activeView, setActiveView] = useState("floor"); // "floor" | "list"
  const { fetchData, loading } = useTablesQRStore();

  // Fetch latest tables and orders on render and view switch
  useEffect(() => {
    fetchData();
    useOrdersStore.getState().fetchData();
  }, [activeView, fetchData]);

  useEffect(() => {
    let isMounted = true;
    const setupSocket = async () => {
      let rId = useProfileStore.getState().profile?._id;
      if (!rId) {
        await useProfileStore.getState().fetchProfile();
        rId = useProfileStore.getState().profile?._id;
      }
      if (!isMounted) return;

      connectAdminSocket(rId, {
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
    };
  }, []);

  if (loading) {
    return (
      <div className="flex-1 flex flex-col items-center justify-center p-12 text-center h-[calc(100vh-7rem)]">
        <div className="inline-block w-8 h-8 border-3 border-primary border-t-transparent rounded-full animate-spin mb-3" />
        <p className="text-sm text-secondary">Loading tables and floor map...</p>
      </div>
    );
  }

  return (
    <div className="flex flex-col h-[calc(100vh-7rem)]">
      {activeView === "floor" ? (
        <FloorMapTab activeView={activeView} setActiveView={setActiveView} />
      ) : (
        <TablesTab activeView={activeView} setActiveView={setActiveView} />
      )}
    </div>
  );
}
