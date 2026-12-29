import { useEffect, useMemo, useState } from "react";
import { Check, ChevronDown, Layers, RotateCcw, Search, UtensilsCrossed } from "lucide-react";
import { toast } from "sonner";
import { useProfileStore } from "../../../store/profileStore";
import Button from "../../../components/ui/Button";

const sameSet = (a, b) => a.length === b.length && a.every((x) => b.includes(x));

function Thumb({ src, alt, className = "w-10 h-10" }) {
  return (
    <div className={`${className} rounded-lg overflow-hidden bg-surface-raised flex items-center justify-center flex-shrink-0`}>
      {src
        ? <img src={src} alt={alt} className="w-full h-full object-cover" />
        : <UtensilsCrossed size={16} className="text-secondary opacity-50" />}
    </div>
  );
}

function FromMenuBadge() {
  return (
    <span className="text-[10px] px-1.5 py-0.5 rounded-full bg-gray-100 text-gray-500 font-medium flex-shrink-0">
      From Menu
    </span>
  );
}

function SkeletonLoader() {
  return (
    <div className="animate-pulse space-y-5">
      <div className="bg-surface rounded-xl border border-theme p-6 space-y-4">
        <div className="h-5 bg-gray-200 dark:bg-gray-700 rounded w-1/4" />
        <div className="grid grid-cols-2 md:grid-cols-3 gap-3">
          {[1, 2, 3, 4, 5, 6].map((i) => <div key={i} className="h-32 bg-gray-200 dark:bg-gray-700 rounded-xl" />)}
        </div>
      </div>
    </div>
  );
}

export default function MenuMasterSection() {
  const {
    menuCategories: categories,
    menuSelection: selection,
    menuLoaded,
    fetchMenuMaster,
    saveMenuSelection,
  } = useProfileStore();

  const [saving, setSaving] = useState(false);

  const [draft, setDraft] = useState(null);
  const [search, setSearch] = useState("");
  const [collapsed, setCollapsed] = useState({});

  useEffect(() => { fetchMenuMaster(); }, [fetchMenuMaster]);

  const current = draft ?? selection;
  const catSet = useMemo(() => new Set(current.categoryIds), [current]);
  const itemSet = useMemo(() => new Set(current.itemIds), [current]);

  const dirty = !!draft && !(sameSet(draft.categoryIds, selection.categoryIds) && sameSet(draft.itemIds, selection.itemIds));

  const patch = (fn) => setDraft((prev) => fn(prev ?? selection));

  const toggleCategory = (cat) =>
    patch((cur) => {
      const on = cur.categoryIds.includes(cat.id);
      const itemIdsOfCat = new Set(cat.items.map((i) => i.id));
      return {
        categoryIds: on ? cur.categoryIds.filter((id) => id !== cat.id) : [...cur.categoryIds, cat.id],
        // Items only make sense under a selected category, so deselecting drops its items.
        itemIds: on ? cur.itemIds.filter((id) => !itemIdsOfCat.has(id)) : cur.itemIds,
      };
    });

  const selectAllCategories = () =>
    patch((cur) => ({ ...cur, categoryIds: categories.map((c) => c.id) }));

  const clearCategories = () => setDraft({ categoryIds: [], itemIds: [] });

  const toggleItem = (item) =>
    patch((cur) => ({
      ...cur,
      itemIds: cur.itemIds.includes(item.id) ? cur.itemIds.filter((id) => id !== item.id) : [...cur.itemIds, item.id],
    }));

  const toggleAllItems = (cat) =>
    patch((cur) => {
      const ids = cat.items.map((i) => i.id);
      const allOn = ids.length > 0 && ids.every((id) => cur.itemIds.includes(id));
      return {
        ...cur,
        itemIds: allOn ? cur.itemIds.filter((id) => !ids.includes(id)) : [...new Set([...cur.itemIds, ...ids])],
      };
    });

  const handleReset = () => {
    setDraft(null);
    toast.info("Changes discarded.");
  };

  const handleSave = async () => {
    setSaving(true);
    const result = await saveMenuSelection(current);
    setSaving(false);
    if (result.success) {
      setDraft(null);
      toast.success("Menu master selection saved.");
    } else {
      toast.error(result.message);
    }
  };

  const query = search.trim().toLowerCase();
  const visibleCategories = query
    ? categories.filter((c) => c.name.toLowerCase().includes(query) || c.items.some((i) => i.name.toLowerCase().includes(query)))
    : categories;
  const selectedCategories = categories.filter((c) => catSet.has(c.id));

  if (!menuLoaded) return <SkeletonLoader />;

  return (
    <div className="bg-surface rounded-2xl border border-theme p-4 sm:p-6 space-y-6">
      {/* Step 1: categories */}
      <div className="space-y-4">
        <div className="pb-3 border-b border-theme-faded">
          <h3 className="text-base font-medium text-theme">Categories</h3>
          <p className="text-xs text-secondary mt-1">
            Pick the categories that apply to your restaurant. Anything you add from the Menu module also appears here.
          </p>
        </div>

        <div className="flex flex-col sm:flex-row sm:items-center gap-2.5">
          <div className="relative flex-1 min-w-0">
            <Search size={15} className="absolute left-3 top-1/2 -translate-y-1/2 text-secondary" />
            <input
              type="search"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Search categories or items..."
              aria-label="Search categories or items"
              className="w-full pl-9 pr-3 py-2 text-sm rounded-lg border border-theme bg-surface text-theme placeholder:text-gray-400 focus-ring-primary"
            />
          </div>
          <div className="flex items-center gap-2 shrink-0">
            <Button type="button" variant="secondary" size="sm" onClick={selectAllCategories} disabled={categories.length === 0} className="flex-1 sm:flex-none">
              Select All
            </Button>
            <Button type="button" variant="secondary" size="sm" onClick={clearCategories} disabled={catSet.size === 0} className="flex-1 sm:flex-none">
              Clear
            </Button>
          </div>
        </div>

        {categories.length === 0 ? (
          <div className="text-center py-10">
            <Layers size={32} className="mx-auto text-secondary opacity-40 mb-2" />
            <p className="text-sm text-theme font-medium">No categories in the master yet</p>
            <p className="text-xs text-secondary mt-1">Add a category here, or create one from the Menu module.</p>
          </div>
        ) : visibleCategories.length === 0 ? (
          <p className="text-sm text-secondary text-center py-8">No categories or items match "{search}".</p>
        ) : (
          <div className="grid grid-cols-2 md:grid-cols-3 xl:grid-cols-4 gap-3">
            {visibleCategories.map((cat) => {
              const on = catSet.has(cat.id);
              return (
                <div
                  key={cat.id}
                  className={`relative rounded-xl border overflow-hidden transition-colors ${on ? "border-primary bg-primary-light/15" : "border-theme bg-surface hover:border-primary/50"}`}
                >
                  <button type="button" aria-pressed={on} onClick={() => toggleCategory(cat)} className="block w-full text-left cursor-pointer">
                    <div className="aspect-[16/9] bg-surface-raised flex items-center justify-center overflow-hidden">
                      {cat.image
                        ? <img src={cat.image} alt={cat.name} className="w-full h-full object-cover" />
                        : <UtensilsCrossed size={28} className="text-secondary opacity-40" />}
                    </div>
                    <div className="p-3">
                      <div className="flex items-center gap-1.5">
                        <p className="text-sm font-medium text-theme truncate">{cat.name}</p>
                        {cat.source === "menu" && <FromMenuBadge />}
                      </div>
                      <p className="text-xs text-secondary">{cat.items.length} {cat.items.length === 1 ? "item" : "items"}</p>
                    </div>
                  </button>

                  <span
                    aria-hidden="true"
                    className={`absolute top-2 left-2 w-5 h-5 rounded-full flex items-center justify-center pointer-events-none ${on ? "bg-primary text-white" : "bg-surface border border-theme"}`}
                  >
                    {on && <Check size={12} strokeWidth={3} />}
                  </span>

                </div>
              );
            })}
          </div>
        )}
      </div>

      {/* Step 2: items, only for selected categories */}
      <div className="pt-6 border-t border-theme-faded space-y-4">
        <div className="pb-3 border-b border-theme-faded">
          <h3 className="text-base font-medium text-theme">Menu Items</h3>
          <p className="text-xs text-secondary mt-1">Choose the items to add from each selected category.</p>
        </div>

        {selectedCategories.length === 0 ? (
          <div className="text-center py-8">
            <Layers size={28} className="mx-auto text-secondary opacity-40 mb-2" />
            <p className="text-sm text-theme font-medium">Select a category first</p>
            <p className="text-xs text-secondary mt-1">Items from the categories you select will show up here.</p>
          </div>
        ) : (
          <div className="divide-y divide-theme-faded border-t border-b border-theme-faded">
            {selectedCategories.map((cat) => {
              const selectedCount = cat.items.filter((i) => itemSet.has(i.id)).length;
              const allOn = cat.items.length > 0 && selectedCount === cat.items.length;
              const isCollapsed = !!collapsed[cat.id];
              return (
                <div key={cat.id} className="py-1">
                  <div className="flex items-center justify-between gap-2 py-2.5">
                    <button
                      type="button"
                      onClick={() => setCollapsed((c) => ({ ...c, [cat.id]: !c[cat.id] }))}
                      aria-expanded={!isCollapsed}
                      className="flex items-center gap-2 flex-1 min-w-0 text-left cursor-pointer"
                    >
                      <ChevronDown size={16} className={`text-secondary flex-shrink-0 transition-transform ${isCollapsed ? "-rotate-90" : ""}`} />
                      <span className="text-sm font-medium text-theme truncate">{cat.name}</span>
                      <span className="text-xs text-secondary flex-shrink-0">{selectedCount} / {cat.items.length}</span>
                    </button>
                    {cat.items.length > 0 && (
                      <Button type="button" variant="secondary" size="sm" onClick={() => toggleAllItems(cat)} className="shrink-0">
                        {allOn ? "Clear" : "Select All"}
                      </Button>
                    )}
                  </div>

                  {!isCollapsed && (
                    cat.items.length === 0 ? (
                      <p className="text-xs text-secondary px-2 py-4 text-center">No items in this category yet.</p>
                    ) : (
                      <ul className="divide-y divide-theme-faded pl-2 sm:pl-6 pb-2">
                        {cat.items.map((item) => (
                          <li key={item.id} className="flex items-center gap-3 py-2">
                            <label className="flex items-center gap-3 flex-1 min-w-0 cursor-pointer">
                              <input
                                type="checkbox"
                                checked={itemSet.has(item.id)}
                                onChange={() => toggleItem(item)}
                                className="w-4 h-4 flex-shrink-0 accent-[var(--color-primary)]"
                              />
                              <Thumb src={item.image} alt={item.name} />
                              <div className="min-w-0 flex-1">
                                <p className="text-sm text-theme truncate">{item.name}</p>
                                {item.description && <p className="text-xs text-secondary truncate">{item.description}</p>}
                              </div>
                            </label>
                            {item.source === "menu" && <FromMenuBadge />}
                          </li>
                        ))}
                      </ul>
                    )
                  )}
                </div>
              );
            })}
          </div>
        )}
      </div>

      {/* Save bar */}
      <div className="sticky bottom-0 z-10 -mx-4 sm:-mx-6 px-4 sm:px-6 py-3 bg-surface border-t border-theme-faded flex flex-col sm:flex-row sm:items-center justify-between gap-3 rounded-b-2xl">
        <p className="text-sm text-theme">
          <span className="font-medium">{current.categoryIds.length}</span> {current.categoryIds.length === 1 ? "category" : "categories"},{" "}
          <span className="font-medium">{current.itemIds.length}</span> {current.itemIds.length === 1 ? "item" : "items"} selected
          {dirty && <span className="text-amber-600 ml-2">Unsaved changes</span>}
        </p>
        <div className="flex flex-wrap items-center gap-2 w-full sm:w-auto">
          {dirty && (
            <Button type="button" variant="secondary" onClick={handleReset} className="flex-1 sm:flex-none">
              <RotateCcw size={14} />
              <span>Discard</span>
            </Button>
          )}
          <Button type="button" onClick={handleSave} loading={saving} disabled={!dirty} className="flex-1 sm:flex-none">
            Save Selection
          </Button>
        </div>
      </div>

    </div>
  );
}
