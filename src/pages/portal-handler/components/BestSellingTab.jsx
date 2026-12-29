import React, { useEffect, useState } from "react";
import { Flame, Plus, Trash2, CheckCircle2 } from "lucide-react";
import { usePortalHandlerStore } from "../../../store/portalHandlerStore";
import { useMenuStore } from "../../../store/menuStore";
import Button from "../../../components/ui/Button";
import SearchInput from "../../../components/ui/SearchInput";
import { PORTAL_LIMITS } from "../utils/portalValidation";

export default function BestSellingTab() {
  const {
    portalData,
    addBestSellingItem,
    removeBestSellingItem,
  } = usePortalHandlerStore();

  const { menuItems: dbItems, fetchMenuData } = useMenuStore();
  const [searchTerm, setSearchTerm] = useState("");

  useEffect(() => {
    fetchMenuData();
  }, [fetchMenuData]);

  // Combine DB items or fallback demo items
  const allAvailableItems =
    dbItems && dbItems.length > 0
      ? dbItems
      : [
          ...(portalData.bestSelling.selectedItems || []),
          ...(portalData.bestSelling.fallbackCatalog || []),
        ];

  const selectedItems = portalData.bestSelling.selectedItems || [];
  const selectedIds = new Set(selectedItems.map((i) => i.id || i._id));

  // Items not yet added to Best Sellers, filtered by search
  const availableToAdd = allAvailableItems.filter((item) => {
    const id = item.id || item._id;
    if (selectedIds.has(id)) return false;
    if (!searchTerm.trim()) return true;
    return (
      item.name?.toLowerCase().includes(searchTerm.toLowerCase()) ||
      (item.categoryName || item.category || "")
        .toLowerCase()
        .includes(searchTerm.toLowerCase())
    );
  });

  return (
    <div className="bg-surface rounded-2xl border border-theme p-4 sm:p-6 space-y-6">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pb-4 border-b border-theme">
        <div className="flex items-start sm:items-center gap-3 min-w-0">
          <div className="w-9 h-9 rounded-xl bg-surface-raised border border-theme text-primary flex items-center justify-center shrink-0">
            <Flame size={18} strokeWidth={1.5} />
          </div>
          <div className="min-w-0">
            <h3 className="text-base font-semibold text-theme">
              Best selling items
            </h3>
            <p className="text-xs text-secondary mt-0.5">
              Curate featured bestsellers shown prominently in the customer portal.
            </p>
          </div>
        </div>

        <span className="px-3 py-1 rounded-full text-xs font-medium font-mono-tabular bg-surface-raised border border-theme text-theme whitespace-nowrap shrink-0 self-start sm:self-auto">
          {selectedItems.length} featured
        </span>
      </div>

      {/* Currently Featured Best Selling Items */}
      <div className="space-y-3">
        <h4 className="text-sm font-semibold text-theme">
          Featured dishes ({selectedItems.length})
        </h4>

        {selectedItems.length === 0 ? (
          <div className="p-6 text-center border border-dashed border-theme rounded-xl text-xs text-secondary">
            No items selected yet. Add dishes from the catalog below.
          </div>
        ) : (
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
            {selectedItems.map((item) => {
              const itemId = item.id || item._id;
              return (
                <div
                  key={itemId}
                  className="px-3.5 py-2.5 rounded-xl border border-theme bg-surface flex items-center justify-between gap-3"
                >
                  <div className="flex items-center gap-2.5 min-w-0">
                    <span
                      className={`w-2 h-2 rounded-full shrink-0 ${
                        item.isVeg ? "bg-[#16a34a]" : "bg-[#dc2626]"
                      }`}
                    />
                    <div className="min-w-0">
                      <h5 className="text-xs font-medium text-theme truncate">
                        {item.name}
                      </h5>
                      <p className="text-[11px] text-secondary truncate">
                        {item.category} · <span className="font-mono-tabular text-theme font-medium">₹{item.price}</span>
                      </p>
                    </div>
                  </div>

                  <button
                    type="button"
                    onClick={() => removeBestSellingItem(itemId)}
                    title="Remove from Best Sellers"
                    className="p-1.5 rounded-lg text-secondary hover:text-[#dc2626] hover:bg-red-500/10 transition-colors shrink-0 cursor-pointer"
                  >
                    <Trash2 size={14} strokeWidth={1.5} />
                  </button>
                </div>
              );
            })}
          </div>
        )}
      </div>

      {/* Available DB Items to Add */}
      <div className="space-y-3 pt-5 border-t border-theme">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <h4 className="text-sm font-semibold text-theme">
            Available menu dishes ({availableToAdd.length})
          </h4>

          <div className="w-full sm:w-64">
            <SearchInput
              value={searchTerm}
              onChange={setSearchTerm}
              delay={150}
              placeholder="Search dish name..."
              maxLength={PORTAL_LIMITS.SEARCH_QUERY}
              showCount
            />
          </div>
        </div>

        {availableToAdd.length === 0 ? (
          <div className="p-6 text-center border border-dashed border-theme rounded-xl text-xs text-secondary">
            {searchTerm ? "No dishes match your search query." : "All available dishes are currently featured."}
          </div>
        ) : (
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-2.5 max-h-[360px] overflow-y-auto pr-1">
            {availableToAdd.map((item) => {
              const itemId = item.id || item._id;
              return (
                <div
                  key={itemId}
                  className="px-3.5 py-2.5 rounded-xl border border-theme bg-surface hover:border-theme-strong flex items-center justify-between gap-2.5 transition-colors"
                >
                  <div className="flex items-center gap-2.5 min-w-0">
                    <span
                      className={`w-2 h-2 rounded-full shrink-0 ${
                        item.isVeg ? "bg-[#16a34a]" : "bg-[#dc2626]"
                      }`}
                    />
                    <div className="min-w-0">
                      <h5 className="text-xs font-medium text-theme truncate">
                        {item.name}
                      </h5>
                      <p className="text-[11px] font-mono-tabular text-secondary truncate">
                        ₹{item.price} · {item.categoryName || item.category || "General"}
                      </p>
                    </div>
                  </div>

                  <Button
                    variant="secondary"
                    size="sm"
                    onClick={() => addBestSellingItem(item)}
                  >
                    <Plus size={13} strokeWidth={1.5} />
                    <span>Add</span>
                  </Button>
                </div>
              );
            })}
          </div>
        )}
      </div>
    </div>
  );
}
