import { useState, useMemo } from "react";
import { Plus, Folder, Pencil, Trash2, Star, Loader2 } from "lucide-react";
import { toast } from "sonner";
import { useNavigate } from "react-router-dom";
import { useMenuStore } from "../../../store/menuStore";
import { useAsyncAction } from "../../../utils/useAsyncAction";
import Button from "../../../components/ui/Button";
import EmptyState from "../../../components/ui/EmptyState";
import Pagination from "../../../components/ui/Pagination";
import CategoryForm from "./CategoryForm";
import DeleteConfirmDialog from "../modals/DeleteConfirmDialog";
import ActionsMenu from "./ActionsMenu";
import { getImageUrl } from "../../../utils/getImageUrl";

export default function CategoriesTab({ tabBar }) {
  const navigate = useNavigate();
  const { categories, menuItems, deleteCategory, updateCategory } = useMenuStore();
  const [showForm, setShowForm] = useState(false);
  const [editCategory, setEditCategory] = useState(null);
  const [deleteCategoryData, setDeleteCategoryData] = useState(null);
  const { isBusy, run } = useAsyncAction();

  // Pagination state
  const [pagination, setPagination] = useState({ page: 1, limit: 10 });

  const paginatedCategories = useMemo(() => {
    const start = (pagination.page - 1) * pagination.limit;
    return categories.slice(start, start + pagination.limit);
  }, [categories, pagination]);

  const getItemCount = (catId) => menuItems.filter((i) => i.categoryId === catId).length;
  const topCategoryCount = categories.filter((c) => c.isTopCategory).length;

  const handleDelete = () =>
    run("delete", async () => {
      try {
        await deleteCategory(deleteCategoryData.id);
        toast.success("Category deleted successfully.");
        setDeleteCategoryData(null);
      } catch (err) {
        toast.error(err.response?.data?.message || "Failed to delete category");
      }
    });

  const handleToggleStatus = (category) =>
    run(`status:${category.id}`, async () => {
      const newStatus = category.status === "active" ? "inactive" : "active";
      try {
        await updateCategory(category.id, { status: newStatus });
        toast.success(`Category marked as ${newStatus}.`);
      } catch (err) {
        toast.error(err.response?.data?.message || "Failed to update status");
      }
    });

  const handleToggleTop = (category) => {
    const isCurrentlyTop = Boolean(category.isTopCategory);
    if (!isCurrentlyTop) {
      const currentTopCount = categories.filter((c) => c.isTopCategory).length;
      if (currentTopCount >= 5) {
        toast.error("You can select up to 5 top categories. Please deselect one first.");
        return;
      }
    }
    return run(`top:${category.id}`, async () => {
      try {
        await updateCategory(category.id, { isTopCategory: !isCurrentlyTop });
        toast.success(
          !isCurrentlyTop
            ? `"${category.name}" added to Top 5 Categories.`
            : `"${category.name}" removed from Top Categories.`
        );
      } catch (err) {
        toast.error(err.response?.data?.message || "Failed to update category");
      }
    });
  };

  return (
    <div className="flex-1 min-h-0 flex flex-col lg:h-full">
      {/* Single Row: Left Tab Buttons · Right Badge & Action */}
      <div className="flex-none mb-3 flex flex-col lg:flex-row lg:items-center justify-between gap-2.5">
        {tabBar}

        <div className="flex flex-wrap items-center justify-between sm:justify-end gap-2.5">
          <span className="text-xs px-2.5 py-1.5 rounded-lg font-medium bg-surface text-theme border border-theme inline-flex items-center gap-1.5 font-mono-tabular">
            <Star size={13} className="text-[#c27803]" strokeWidth={1.75} />
            Top categories: {topCategoryCount} / 5 selected
          </span>
          <Button className="w-full sm:w-auto justify-center" onClick={() => { setEditCategory(null); setShowForm(true); }}>
            <Plus size={16} /> Add Category
          </Button>
        </div>
      </div>

      {!categories.length ? (
        <div className="flex-1 min-h-0 flex items-center justify-center bg-surface border border-theme rounded-xl p-8">
          <EmptyState
            title="No categories selected"
            description="You haven't selected any categories from the Restaurant Profile, or created custom ones."
            actionLabel="Go to Profile"
            onAction={() => navigate("/profile")}
          />
        </div>
      ) : (
        <div className="flex-1 min-h-0 flex flex-col bg-surface border border-theme rounded-xl overflow-hidden">
          {/* Mobile List View */}
          <div className="md:hidden divide-y divide-theme-faded lg:flex-1 lg:overflow-y-auto">
            {paginatedCategories.map((category) => (
              <div key={category.id} className="p-4 flex items-center justify-between gap-3">
                <div className="flex items-center gap-3 min-w-0 flex-1">
                  <div className="w-11 h-11 rounded-xl bg-surface-raised border border-theme flex items-center justify-center text-secondary shrink-0 overflow-hidden">
                    {category.image || category.imageUrl ? (
                      <img src={getImageUrl(category.image || category.imageUrl)} alt={category.name} className="w-full h-full object-cover" onError={(e) => { e.currentTarget.style.display = "none"; }} />
                    ) : (
                      <Folder size={16} strokeWidth={1.5} />
                    )}
                  </div>
                  <div className="min-w-0 flex-1">
                    <p className="font-medium text-sm text-theme truncate">{category.name}</p>
                    <div className="flex items-center gap-3 mt-1 text-xs">
                      <span className="font-mono-tabular text-secondary">{getItemCount(category.id)} items</span>
                      <span className={`inline-flex items-center gap-1 font-medium ${category.status === "active" ? "text-[#16a34a]" : "text-muted"}`}>
                        <span className={`w-1.5 h-1.5 rounded-full ${category.status === "active" ? "bg-[#16a34a]" : "bg-theme-strong"}`} />
                        {category.status === "active" ? "Active" : "Inactive"}
                      </span>
                    </div>
                  </div>
                </div>
                <div className="flex items-center gap-1.5 shrink-0">
                  <button
                    type="button"
                    disabled={isBusy(`top:${category.id}`)}
                    onClick={() => handleToggleTop(category)}
                    aria-label={category.isTopCategory ? "Remove from Top 5 Categories" : "Select as Top 5"}
                    className={`p-2 rounded-lg border transition-colors cursor-pointer disabled:opacity-50 disabled:cursor-not-allowed ${
                      category.isTopCategory
                        ? "bg-primary-light text-primary border-primary/20"
                        : "bg-surface text-muted border-theme"
                    }`}
                  >
                    {isBusy(`top:${category.id}`) ? (
                      <Loader2 size={14} className="animate-spin text-primary" />
                    ) : (
                      <Star size={14} className={category.isTopCategory ? "fill-current" : ""} />
                    )}
                  </button>
                  <ActionsMenu
                    onEdit={() => { setEditCategory(category); setShowForm(true); }}
                    onToggle={() => handleToggleStatus(category)}
                    onDelete={() => setDeleteCategoryData(category)}
                  />
                </div>
              </div>
            ))}
          </div>

          <div className="hidden md:block flex-1 min-h-0 overflow-y-auto overflow-x-auto">
            <table className="w-full text-sm border-collapse text-left">
              <thead className="bg-surface-raised border-b border-theme sticky top-0 z-10">
                <tr>
                  <th className="text-left px-5 py-3 text-[12px] font-medium text-secondary">Category</th>
                  <th className="text-left px-4 py-3 text-[12px] font-medium text-secondary">Top 5</th>
                  <th className="text-left px-4 py-3 text-[12px] font-medium text-secondary">Items</th>
                  <th className="text-left px-4 py-3 text-[12px] font-medium text-secondary">Status</th>
                  <th className="text-right px-5 py-3 text-[12px] font-medium text-secondary">Actions</th>
                </tr>
              </thead>
              <tbody>
                {paginatedCategories.map((category) => (
                  <tr key={category.id} className="border-b border-theme last:border-0 hover:bg-surface-raised/60 transition-colors">
                    <td className="px-5 py-3.5">
                      <div className="flex items-center gap-3">
                        <div className="w-10 h-10 rounded-lg bg-surface-raised border border-theme flex items-center justify-center text-secondary flex-shrink-0 overflow-hidden">
                          {category.image || category.imageUrl ? <img src={getImageUrl(category.image || category.imageUrl)} alt={category.name} className="w-full h-full object-cover" onError={(e) => { e.currentTarget.style.display = "none"; }} /> : <Folder size={16} strokeWidth={1.5} />}
                        </div>
                        <div>
                          <p className="font-medium text-theme">{category.name}</p>
                          {category.description && <p className="text-xs text-secondary line-clamp-1">{category.description}</p>}
                        </div>
                      </div>
                    </td>
                    <td className="px-4 py-3.5">
                      <button
                        type="button"
                        disabled={isBusy(`top:${category.id}`)}
                        onClick={() => handleToggleTop(category)}
                        className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded-md text-xs font-medium transition-colors cursor-pointer disabled:opacity-50 disabled:cursor-not-allowed ${
                          category.isTopCategory
                            ? "bg-primary-light text-primary border border-primary/20"
                            : "bg-surface text-secondary border border-theme hover:border-theme-strong hover:text-theme"
                        }`}
                        title={
                          category.isTopCategory
                            ? "Remove from Top 5 Categories"
                            : "Select as one of Top 5 Categories"
                        }
                      >
                        {isBusy(`top:${category.id}`) ? (
                          <Loader2 size={13} className="animate-spin text-primary" />
                        ) : (
                          <Star
                            size={13}
                            className={
                              category.isTopCategory
                                ? "fill-current text-primary"
                                : "text-muted"
                            }
                          />
                        )}
                        <span>{category.isTopCategory ? "Top 5" : "Set top"}</span>
                      </button>
                    </td>
                    <td className="px-4 py-3.5 text-theme font-medium font-mono-tabular">{getItemCount(category.id)}</td>
                    <td className="px-4 py-3.5">
                      <span className={`inline-flex items-center gap-1.5 text-xs font-medium ${category.status === "active" ? "text-[#16a34a]" : "text-muted"}`}>
                        <span className={`w-1.5 h-1.5 rounded-full ${category.status === "active" ? "bg-[#16a34a]" : "bg-theme-strong"}`} />
                        {category.status === "active" ? "Active" : "Inactive"}
                      </span>
                    </td>
                    <td className="px-5 py-3.5 text-right">
                      <ActionsMenu
                        onEdit={() => { setEditCategory(category); setShowForm(true); }}
                        onToggle={() => handleToggleStatus(category)}
                        onDelete={() => setDeleteCategoryData(category)}
                      />
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>

          {/* Pinned Bottom Pagination */}
          <Pagination
            pagination={pagination}
            totalItems={categories.length}
            onPageChange={(newPage) => setPagination((prev) => ({ ...prev, page: newPage }))}
            onLimitChange={(newLimit) => setPagination({ page: 1, limit: newLimit })}
            itemName="categories"
          />
        </div>
      )}

      <CategoryForm
        isOpen={showForm}
        onClose={() => { setShowForm(false); setEditCategory(null); }}
        editCategory={editCategory}
      />

      {deleteCategoryData && (
        <DeleteConfirmDialog
          title="Delete Category?"
          message={`Are you sure you want to delete "${deleteCategoryData.name}"?`}
          itemCount={getItemCount(deleteCategoryData.id)}
          loading={isBusy("delete")}
          onConfirm={handleDelete}
          onCancel={() => !isBusy("delete") && setDeleteCategoryData(null)}
        />
      )}
    </div>
  );
}
