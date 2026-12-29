import { useState, useEffect } from "react";
import MenuItemsTab from "./components/MenuItemsTab";
import CategoriesTab from "./components/CategoriesTab";
import CombosTab from "./components/CombosTab";
import { useMenuStore } from "../../store/menuStore";

const TABS = [
  { id: "items", label: "Menu Items" },
  { id: "categories", label: "Categories" },
  { id: "combos", label: "Combos" },
];

export default function MenuPage() {
  const [activeTab, setActiveTab] = useState("items");

  const { fetchMenuData, loading, error } = useMenuStore();

  useEffect(() => {
    fetchMenuData();
  }, [activeTab, fetchMenuData]);

  if (loading) {
    return (
      <div className="flex-1 flex flex-col items-center justify-center p-6 sm:p-12 text-center min-h-[calc(100dvh-7rem)] lg:h-[calc(100dvh-7rem)]">
        <div className="inline-block w-7 h-7 border-2 border-primary border-t-transparent rounded-full animate-spin mb-3" />
        <p className="text-sm text-secondary">Loading menu...</p>
      </div>
    );
  }

  if (error) {
    return (
      <div className="p-6 text-red-600 dark:text-red-400 bg-red-50 dark:bg-red-950/30 rounded-lg border border-red-200 dark:border-red-900/50 flex items-center justify-between gap-4">
        <span className="text-sm font-medium">{error}</span>
        <button
          type="button"
          onClick={() => fetchMenuData(true)}
          className="px-3 py-1.5 rounded-lg bg-red-600 hover:bg-red-700 text-white text-xs font-semibold shrink-0 cursor-pointer transition-colors"
        >
          Retry
        </button>
      </div>
    );
  }

  return (
    <div className="flex flex-col min-h-[calc(100dvh-7rem)] lg:h-[calc(100dvh-7rem)]">
      {/* Tabs Bar & Content Card */}
      <div className="flex-1 min-h-0 flex flex-col bg-surface rounded-2xl border border-theme overflow-hidden">
        <div className="flex-none flex items-center gap-1 px-4 py-2.5 border-b border-theme overflow-x-auto bg-surface-raised">
          {TABS.map((tab) => (
            <button
              key={tab.id}
              onClick={() => setActiveTab(tab.id)}
              className={`px-3.5 py-1.5 rounded-lg text-[13px] font-medium whitespace-nowrap transition-colors cursor-pointer ${
                activeTab === tab.id
                  ? "bg-surface text-theme border border-theme"
                  : "text-secondary hover:text-theme"
              }`}
            >
              {tab.label}
            </button>
          ))}
        </div>

        <div className="flex-1 min-h-0 flex flex-col p-4 overflow-hidden">
          {activeTab === "items" && <MenuItemsTab />}
          {activeTab === "categories" && <CategoriesTab />}
          {activeTab === "combos" && <CombosTab />}
        </div>
      </div>
    </div>
  );
}
