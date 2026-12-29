import { useState, useEffect } from "react";
import { Sparkles } from "lucide-react";
import MenuItemsTab from "./components/MenuItemsTab";
import CategoriesTab from "./components/CategoriesTab";
import CombosTab from "./components/CombosTab";
import MenuPromptModal from "./components/MenuPromptModal";
import { useMenuStore } from "../../store/menuStore";

const TABS = [
  { id: "items", label: "Menu Items" },
  { id: "categories", label: "Categories" },
  { id: "combos", label: "Combos" },
];

export default function MenuPage() {
  const [activeTab, setActiveTab] = useState("items");
  const [showPromptModal, setShowPromptModal] = useState(false);

  const { fetchMenuData, loading, error } = useMenuStore();

  useEffect(() => {
    fetchMenuData();
  }, [activeTab, fetchMenuData]);

  if (loading) {
    return (
      <div className="flex-1 flex flex-col items-center justify-center p-6 sm:p-12 text-center min-h-[calc(100dvh-8.25rem)] lg:h-[calc(100dvh-8.25rem)]">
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

  const tabBar = (
    <div
      className="flex items-center gap-2 overflow-x-auto scrollbar-none pb-0.5 lg:pb-0 shrink-0"
      role="tablist"
    >
      {TABS.map((tab) => {
        const isActive = activeTab === tab.id;
        return (
          <button
            key={tab.id}
            type="button"
            role="tab"
            aria-selected={isActive}
            onClick={() => setActiveTab(tab.id)}
            className={`inline-flex items-center h-9 px-3.5 rounded-xl text-xs sm:text-sm font-medium whitespace-nowrap transition-colors duration-150 cursor-pointer shrink-0 border ${
              isActive
                ? "bg-primary text-white border-primary"
                : "bg-surface text-secondary border-theme hover:text-theme hover:bg-surface-raised"
            }`}
          >
            {tab.label}
          </button>
        );
      })}
      <button
        type="button"
        onClick={() => setShowPromptModal(true)}
        title="Generate AI image prompt"
        aria-label="Generate AI image prompt"
        className="inline-flex items-center justify-center h-9 w-9 rounded-xl border border-theme bg-surface text-secondary hover:text-primary hover:bg-surface-raised transition-colors duration-150 cursor-pointer shrink-0"
      >
        <Sparkles size={16} strokeWidth={1.5} />
      </button>
    </div>
  );

  return (
    <div className="flex flex-col min-h-[calc(100dvh-8.25rem)] lg:h-[calc(100dvh-8.25rem)]">
      {activeTab === "items" && <MenuItemsTab tabBar={tabBar} />}
      {activeTab === "categories" && <CategoriesTab tabBar={tabBar} />}
      {activeTab === "combos" && <CombosTab tabBar={tabBar} />}

      <MenuPromptModal isOpen={showPromptModal} onClose={() => setShowPromptModal(false)} />
    </div>
  );
}
