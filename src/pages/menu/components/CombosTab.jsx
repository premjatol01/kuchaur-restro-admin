import { useState, useMemo } from "react";
import { Plus, Package } from "lucide-react";
import { toast } from "sonner";
import { useMenuStore } from "../../../store/menuStore";
import { useAsyncAction } from "../../../utils/useAsyncAction";
import Button from "../../../components/ui/Button";
import EmptyState from "../../../components/ui/EmptyState";
import Pagination from "../../../components/ui/Pagination";
import ComboForm from "./ComboForm";
import DeleteConfirmDialog from "../modals/DeleteConfirmDialog";
import ActionsMenu from "./ActionsMenu";
import { getImageUrl } from "../../../utils/getImageUrl";

export default function CombosTab({ tabBar }) {
  const { combos, menuItems, updateCombo, deleteCombo } = useMenuStore();
  const [showForm, setShowForm] = useState(false);
  const [editCombo, setEditCombo] = useState(null);
  const [deleteComboData, setDeleteComboData] = useState(null);
  const { isBusy, run } = useAsyncAction();

  // Pagination state
  const [pagination, setPagination] = useState({ page: 1, limit: 10 });

  const paginatedCombos = useMemo(() => {
    const start = (pagination.page - 1) * pagination.limit;
    return combos.slice(start, start + pagination.limit);
  }, [combos, pagination]);

  const getItemsCount = (itemIds) => itemIds.length;

  const getOriginalTotal = (itemIds) => {
    return itemIds.reduce((sum, id) => {
      const item = menuItems.find((i) => i.id === id);
      return sum + (item?.price || 0);
    }, 0);
  };

  const handleToggleStatus = async (combo) => {
    const newStatus = combo.status === "available" ? "unavailable" : "available";
    try {
      await updateCombo(combo.id, { status: newStatus });
      toast.success(`Combo marked as ${newStatus}.`);
    } catch (err) {
      toast.error(err.response?.data?.message || "Failed to update status");
    }
  };

  const handleDelete = () =>
    run("delete", async () => {
      try {
        await deleteCombo(deleteComboData.id);
        toast.success("Combo deleted successfully.");
        setDeleteComboData(null);
      } catch (err) {
        toast.error(err.response?.data?.message || "Failed to delete combo");
      }
    });

  return (
    <div className="flex-1 min-h-0 flex flex-col lg:h-full">
      {/* Single Row: Left Tab Buttons · Right Action */}
      <div className="flex-none mb-3 flex flex-col sm:flex-row sm:items-center justify-between gap-2.5">
        {tabBar}

        <Button className="w-full sm:w-auto justify-center" onClick={() => { setEditCombo(null); setShowForm(true); }}>
          <Plus size={16} /> Create Combo
        </Button>
      </div>

      {!combos.length ? (
        <div className="flex-1 min-h-0 flex items-center justify-center bg-surface border border-theme rounded-xl p-8">
          <EmptyState
            title="No combos yet"
            description="Create a combo by combining multiple menu items."
            actionLabel="+ Create Combo"
            onAction={() => setShowForm(true)}
          />
        </div>
      ) : (
        <div className="flex-1 min-h-0 flex flex-col bg-surface border border-theme rounded-xl overflow-hidden">
          {/* Mobile List View */}
          <div className="md:hidden divide-y divide-theme-faded lg:flex-1 lg:overflow-y-auto">
            {paginatedCombos.map((combo) => (
              <div key={combo.id} className="p-4 flex items-center justify-between gap-3">
                <div className="flex items-center gap-3 min-w-0 flex-1">
                  <div className="w-11 h-11 rounded-xl bg-surface-raised border border-theme flex items-center justify-center text-secondary shrink-0 overflow-hidden">
                    {combo.image || combo.imageUrl ? (
                      <img src={getImageUrl(combo.image || combo.imageUrl)} alt={combo.name} className="w-full h-full object-cover rounded-xl" onError={(e) => { e.currentTarget.style.display = "none"; }} />
                    ) : (
                      <Package size={16} strokeWidth={1.5} />
                    )}
                  </div>
                  <div className="min-w-0 flex-1">
                    <p className="font-medium text-sm text-theme truncate">{combo.name}</p>
                    <div className="flex items-center gap-2.5 mt-1 text-xs flex-wrap">
                      <span className="font-medium font-mono-tabular text-theme">₹{combo.price}</span>
                      <span className="text-secondary font-mono-tabular">{getItemsCount(combo.itemIds)} items</span>
                      <span className={`inline-flex items-center gap-1 font-medium ${combo.status === "available" ? "text-[#16a34a]" : "text-muted"}`}>
                        <span className={`w-1.5 h-1.5 rounded-full ${combo.status === "available" ? "bg-[#16a34a]" : "bg-theme-strong"}`} />
                        {combo.status === "available" ? "Available" : "Unavailable"}
                      </span>
                    </div>
                  </div>
                </div>
                <ActionsMenu
                  onEdit={() => { setEditCombo(combo); setShowForm(true); }}
                  onToggle={() => handleToggleStatus(combo)}
                  onDelete={() => setDeleteComboData(combo)}
                />
              </div>
            ))}
          </div>

          <div className="hidden md:block flex-1 min-h-0 overflow-y-auto overflow-x-auto">
            <table className="w-full text-sm border-collapse text-left">
              <thead className="bg-surface-raised border-b border-theme sticky top-0 z-10">
                <tr>
                  <th className="text-left px-5 py-3 text-[12px] font-medium text-secondary">Combo</th>
                  <th className="text-left px-4 py-3 text-[12px] font-medium text-secondary">Items</th>
                  <th className="text-left px-4 py-3 text-[12px] font-medium text-secondary hidden md:table-cell">Original value</th>
                  <th className="text-left px-4 py-3 text-[12px] font-medium text-secondary">Combo price</th>
                  <th className="text-left px-4 py-3 text-[12px] font-medium text-secondary">Status</th>
                  <th className="text-right px-5 py-3 text-[12px] font-medium text-secondary">Actions</th>
                </tr>
              </thead>
              <tbody>
                {paginatedCombos.map((combo) => {
                  const originalTotal = getOriginalTotal(combo.itemIds);
                  return (
                    <tr key={combo.id} className="border-b border-theme last:border-0 hover:bg-surface-raised/60 transition-colors">
                      <td className="px-5 py-3.5">
                        <div className="flex items-center gap-3">
                          <div className="w-10 h-10 rounded-lg bg-surface-raised border border-theme flex items-center justify-center text-secondary flex-shrink-0 overflow-hidden">
                            {combo.image || combo.imageUrl ? (
                              <img 
                                src={getImageUrl(combo.image || combo.imageUrl)} 
                                alt={combo.name} 
                                className="w-full h-full object-cover rounded-lg" 
                                onError={(e) => { e.currentTarget.style.display = "none"; }} 
                              />
                            ) : (
                              <Package size={16} strokeWidth={1.5} />
                            )}
                          </div>
                          <div>
                            <p className="font-medium text-theme">{combo.name}</p>
                            {combo.description && <p className="text-xs text-secondary line-clamp-1">{combo.description}</p>}
                          </div>
                        </div>
                      </td>
                      <td className="px-4 py-3.5 text-theme font-mono-tabular">{getItemsCount(combo.itemIds)} items</td>
                      <td className="px-4 py-3.5 text-secondary hidden md:table-cell font-mono-tabular">₹{originalTotal}</td>
                      <td className="px-4 py-3.5 font-medium text-theme font-mono-tabular">₹{combo.price}</td>
                      <td className="px-4 py-3.5">
                        <span className={`inline-flex items-center gap-1.5 text-xs font-medium ${combo.status === "available" ? "text-[#16a34a]" : "text-muted"}`}>
                          <span className={`w-1.5 h-1.5 rounded-full ${combo.status === "available" ? "bg-[#16a34a]" : "bg-theme-strong"}`} />
                          {combo.status === "available" ? "Available" : "Unavailable"}
                        </span>
                      </td>
                      <td className="px-5 py-3.5 text-right">
                        <ActionsMenu
                          onEdit={() => { setEditCombo(combo); setShowForm(true); }}
                          onToggle={() => handleToggleStatus(combo)}
                          onDelete={() => setDeleteComboData(combo)}
                        />
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>

          {/* Pinned Bottom Pagination */}
          <Pagination
            pagination={pagination}
            totalItems={combos.length}
            onPageChange={(newPage) => setPagination((prev) => ({ ...prev, page: newPage }))}
            onLimitChange={(newLimit) => setPagination({ page: 1, limit: newLimit })}
            itemName="combos"
          />
        </div>
      )}

      <ComboForm
        isOpen={showForm}
        onClose={() => { setShowForm(false); setEditCombo(null); }}
        editCombo={editCombo}
      />

      {deleteComboData && (
        <DeleteConfirmDialog
          title="Delete Combo?"
          message={`Are you sure you want to delete "${deleteComboData.name}"? This action cannot be undone.`}
          loading={isBusy("delete")}
          onConfirm={handleDelete}
          onCancel={() => !isBusy("delete") && setDeleteComboData(null)}
        />
      )}
    </div>
  );
}
