import React, { useEffect } from "react";
import { Check, CheckCircle2, Layers } from "lucide-react";
import { toast } from "sonner";
import { usePortalHandlerStore } from "../../../store/portalHandlerStore";
import { useMenuStore } from "../../../store/menuStore";

export default function TopCategoriesTab() {
  const { portalData, toggleCategorySelection } = usePortalHandlerStore();
  const { categories: dbCategories, fetchMenuData, loading } = useMenuStore();

  useEffect(() => {
    fetchMenuData();
  }, [fetchMenuData]);

  // Combine DB categories or fallback demo categories
  const allCategories =
    dbCategories && dbCategories.length > 0
      ? dbCategories
      : portalData.topCategories.fallbackList || [];

  const selectedIds = portalData.topCategories.selectedIds || [];
  const selectedCount = selectedIds.length;

  return (
    <div className="bg-surface rounded-2xl border border-theme p-4 sm:p-6 space-y-5">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pb-4 border-b border-theme">
        <div className="flex items-start sm:items-center gap-3 min-w-0">
          <div className="w-9 h-9 rounded-xl bg-surface-raised border border-theme text-primary flex items-center justify-center shrink-0">
            <Layers size={18} strokeWidth={1.5} />
          </div>
          <div className="min-w-0">
            <h3 className="text-base font-semibold text-theme">
              Top 5 featured categories
            </h3>
            <p className="text-xs text-secondary mt-0.5">
              Select up to 5 categories from your menu to highlight on the customer ordering portal.
            </p>
          </div>
        </div>

        {/* Selected Count Indicator */}
        <span
          className={`px-3 py-1 rounded-full text-xs font-medium font-mono-tabular border whitespace-nowrap shrink-0 self-start sm:self-auto ${
            selectedCount === 5
              ? "bg-emerald-500/10 border-emerald-500/30 text-[#16a34a]"
              : selectedCount > 0
              ? "bg-primary-light/15 border-primary/30 text-primary"
              : "bg-surface-raised border-theme text-secondary"
          }`}
        >
          {selectedCount} / 5 selected
        </span>
      </div>

      {/* Available Categories Grid */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
        {allCategories.map((category) => {
          const catId = category.id || category._id;
          const isSelected = selectedIds.includes(catId);
          const selectedIndex = isSelected ? selectedIds.indexOf(catId) + 1 : null;

          return (
            <div
              key={catId}
              onClick={() => toggleCategorySelection(catId)}
              className={`p-3.5 rounded-xl border transition-colors cursor-pointer flex items-center justify-between gap-3 select-none ${
                isSelected
                  ? "bg-primary-light/15 border-primary"
                  : "bg-surface hover:bg-surface-raised border-theme hover:border-theme-strong"
              }`}
            >
              <div className="flex items-center gap-3 min-w-0">
                <div
                  className={`w-5 h-5 rounded-md flex items-center justify-center shrink-0 transition-colors ${
                    isSelected
                      ? "bg-primary text-white"
                      : "border border-theme bg-surface"
                  }`}
                >
                  {isSelected ? <Check size={13} strokeWidth={2.5} /> : null}
                </div>

                <div className="min-w-0">
                  <h4
                    className={`text-sm font-medium truncate ${
                      isSelected ? "text-primary" : "text-theme"
                    }`}
                  >
                    {category.name}
                  </h4>
                  <p className="text-[11px] font-mono-tabular text-secondary mt-0.5">
                    {category.itemCount || 0} menu items
                  </p>
                </div>
              </div>

              {isSelected && (
                <span className="text-[11px] font-medium font-mono-tabular px-2 py-0.5 rounded-md bg-primary text-white whitespace-nowrap shrink-0">
                  Slot #{selectedIndex}
                </span>
              )}
            </div>
          );
        })}
      </div>
    </div>
  );
}
