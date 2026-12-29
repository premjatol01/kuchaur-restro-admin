import { useEffect, useMemo, useState } from "react";
import { Check, Copy, FileText } from "lucide-react";
import { toast } from "sonner";
import Modal from "../../../components/ui/Modal";
import Button from "../../../components/ui/Button";
import { useMenuStore } from "../../../store/menuStore";
import { useProfileStore } from "../../../store/profileStore";

const SCOPE_OPTIONS = [
  { id: "available", label: "Available menu" },
  { id: "all", label: "All entries" },
];

const PAGE_COUNT_OPTIONS = [
  { value: "auto", label: "Auto-fill complete A4 pages" },
  { value: "1", label: "Fit on 1 full A4 page" },
  { value: "2", label: "Split across 2 full A4 pages" },
  { value: "3", label: "Split across 3 full A4 pages" },
];

const formatRupees = (val) => `₹${Number(val || 0).toLocaleString("en-IN")}`;

function formatItemPricing(item) {
  if (item?.hasVariants && Array.isArray(item.variants) && item.variants.length > 0) {
    const valid = item.variants.filter((v) => Number(v?.price) > 0);
    if (valid.length > 0) {
      return {
        isVariant: true,
        variantNames: valid.map((v) => v.name),
        text: valid.map((v) => `${v.name} ${formatRupees(v.price)}`).join(" | "),
      };
    }
  }
  return {
    isVariant: false,
    variantNames: [],
    text: formatRupees(item?.price || 0),
  };
}

// Balance category blocks across pages so each A4 poster feels evenly filled.
function distributeSectionsAcrossPages(sections, targetPages) {
  if (sections.length === 0) return [];
  const pageCount = Math.min(Math.max(1, targetPages), sections.length);
  const pages = Array.from({ length: pageCount }, () => ({ sections: [], weight: 0 }));

  sections.forEach((sec) => {
    const secWeight = 3 + sec.items.length; // header + dish photo weight + row lines
    let lightestIdx = 0;
    for (let i = 1; i < pages.length; i += 1) {
      if (pages[i].weight < pages[lightestIdx].weight) {
        lightestIdx = i;
      }
    }
    pages[lightestIdx].sections.push(sec);
    pages[lightestIdx].weight += secWeight;
  });

  return pages.filter((p) => p.sections.length > 0);
}

export default function MenuPromptModal({ isOpen, onClose }) {
  const { categories, menuItems, combos } = useMenuStore();
  const profile = useProfileStore((state) => state.profile);
  const fetchProfile = useProfileStore((state) => state.fetchProfile);

  const [scope, setScope] = useState("available");
  const [pageMode, setPageMode] = useState("auto");
  const [copied, setCopied] = useState(false);

  useEffect(() => {
    if (isOpen && !profile?.name) {
      fetchProfile();
    }
    if (!isOpen) {
      setCopied(false);
    }
  }, [isOpen, profile?.name, fetchProfile]);

  const restaurantName = (profile?.name || "Your Restaurant").trim();
  const restaurantTagline = (profile?.tagline || "").trim();
  const restaurantPhone = (profile?.contact?.primaryPhone || "").trim();
  const restaurantCity = (profile?.address?.city || "").trim();

  const { activeCategories, groupedSections, totalDishes, totalCombos } = useMemo(() => {
    const filterActive = (entry, availableKey = "status", availableVal = "available") =>
      scope === "all" ? true : (entry?.[availableKey] || availableVal) === availableVal;

    const visibleCats = categories.filter((c) =>
      scope === "all" ? true : (c?.status || "active") === "active"
    );
    const visibleItems = menuItems.filter((i) => filterActive(i, "status", "available"));
    const visibleCombos = combos.filter((c) => filterActive(c, "status", "available"));

    const itemById = new Map(menuItems.map((i) => [i.id, i]));
    const catById = new Map(visibleCats.map((c) => [c.id, c]));

    const sections = [];

    visibleCats.forEach((cat) => {
      const itemsInCat = visibleItems.filter((i) => i.categoryId === cat.id);
      if (itemsInCat.length > 0 || scope === "all") {
        sections.push({
          title: cat.name,
          subtitle: cat.description?.trim() ? cat.description.trim().slice(0, 80) : "",
          items: itemsInCat.map((item) => ({
            name: item.name,
            pricing: formatItemPricing(item),
          })),
        });
      }
    });

    const uncategorized = visibleItems.filter((i) => !i.categoryId || !catById.has(i.categoryId));
    if (uncategorized.length > 0) {
      sections.push({
        title: "House Specials",
        subtitle: "",
        items: uncategorized.map((item) => ({
          name: item.name,
          pricing: formatItemPricing(item),
        })),
      });
    }

    if (visibleCombos.length > 0) {
      sections.push({
        title: "Combos & Value Meals",
        subtitle: "Curated multi-dish platters",
        items: visibleCombos.map((combo) => {
          const included = (combo.itemIds || [])
            .map((id) => itemById.get(id)?.name)
            .filter(Boolean)
            .join(" + ");
          return {
            name: included ? `${combo.name} (${included})` : combo.name,
            pricing: {
              isVariant: false,
              variantNames: [],
              text: formatRupees(combo.price || 0),
            },
          };
        }),
      });
    }

    return {
      activeCategories: visibleCats,
      groupedSections: sections,
      totalDishes: visibleItems.length,
      totalCombos: visibleCombos.length,
    };
  }, [categories, menuItems, combos, scope]);

  const totalEntries = totalDishes + totalCombos;
  const computedPages = useMemo(() => {
    if (groupedSections.length === 0) return 1;
    if (pageMode !== "auto") {
      return Math.min(Number(pageMode), Math.max(1, groupedSections.length));
    }
    // Aim for ~26-30 menu lines per complete A4 poster page so every page looks full
    const totalWeight = groupedSections.reduce((sum, s) => sum + 3 + s.items.length, 0);
    return Math.max(1, Math.ceil(totalWeight / 28));
  }, [groupedSections, pageMode]);

  const promptText = useMemo(() => {
    if (groupedSections.length === 0 || (totalDishes === 0 && totalCombos === 0)) {
      return `No ${scope === "available" ? "available " : ""}menu items or combos were found for "${restaurantName}". Add items or switch to "All entries".`;
    }

    const pages = distributeSectionsAcrossPages(groupedSections, computedPages);
    const totalPages = pages.length;

    const headerMetaParts = [restaurantTagline, restaurantCity, restaurantPhone ? `Order / Call: +91 ${restaurantPhone}` : ""]
      .filter(Boolean)
      .join(" | ");

    const pageBlocks = pages.map((page, idx) => {
      const pageNum = idx + 1;
      const isFirst = pageNum === 1;
      const isLast = pageNum === totalPages;

      const sectionText = page.sections
        .map((sec) => {
          const hasVariants = sec.items.some((i) => i.pricing.isVariant);
          const sampleVariants = sec.items.find((i) => i.pricing.isVariant)?.pricing.variantNames || [];
          const sizeNote = hasVariants
            ? ` (Multi-size columns: ${sampleVariants.join(" / ")})`
            : "";

          const itemLines = sec.items.map(
            (i) => `    - ${i.name} ...... ${i.pricing.text}`
          );
          return `  [${sec.title.toUpperCase()}]${sizeNote}\n  * Include one appetizing plated dish photo beside this category section.\n${itemLines.join("\n")}`;
        })
        .join("\n\n");

      return [
        `--- A4 MENU PAGE ${pageNum} OF ${totalPages} ---`,
        isFirst
          ? `TOP HEADER BANNER: "${restaurantName}"${headerMetaParts ? ` (${headerMetaParts})` : ""} + subtitle "FOOD MENU"`
          : `TOP MINI HEADER: "${restaurantName} — Menu (Page ${pageNum})"`,
        `2-COLUMN POSTER SECTIONS (Distribute left and right columns evenly to fill the complete page edge-to-edge):`,
        sectionText,
        isLast && (restaurantPhone || restaurantCity)
          ? `BOTTOM FOOTER STRIP: Full-width footer band with "${restaurantName}"${restaurantCity ? ` · ${restaurantCity}` : ""}${restaurantPhone ? ` · +91 ${restaurantPhone}` : ""} to anchor the bottom edge.`
          : `BOTTOM EDGE: Extend category cards/columns down to the safe bottom margin so no blank space remains.`,
      ].join("\n");
    });

    return [
      `Design ${totalPages} print-ready A4 vertical restaurant menu card poster(s) (210 × 297 mm portrait, 300 DPI) for "${restaurantName}", styled after a classic commercial special food menu poster that fills the complete page with balanced visual density.`,
      ``,
      `DESIGN & POSTER LAYOUT DIRECTION:`,
      `- Canvas Fill: Fill the entire A4 page cleanly from top banner to bottom footer (balanced 2-column grid, zero big empty whitespace gaps). Adjust spacing slightly if needed so every category section and dish price fits comfortably on the page without crowding or clipping.`,
      `- Color & Typography: Warm rich charcoal/deep slate or warm dark parchment backdrop with appetizing saffron-orange (#EA6513 / #D9480F) and golden amber highlights, crisp white/cream legible dish names on the left, and right-aligned tabular ₹ prices.`,
      `- Category Headers & Food Photography: Give every category a bold ribbon or pill header paired with an appetizing circular/cutout top-angle food photograph of a signature dish from that category (like a modern printed restaurant food menu poster).`,
      `- Portion Size Columns (Small / Half / Large): For items with multiple sizes (Quarter / Small / Half / Medium / Large / Full), align clean mini column headers above the right-side prices so diners can compare each size price at a glance.`,
      `- Print Accuracy: Spell every dish name, category title, and exact ₹ price cleanly and accurately with no garbled characters, no watermarks, and crisp contrast.`,
      ``,
      `MENU COVERAGE SUMMARY:`,
      `- Restaurant Name on Page 1 Header: "${restaurantName}"`,
      `- Total Categories: ${activeCategories.length} | Total Dishes: ${totalDishes} | Combos: ${totalCombos} | Target A4 Pages: ${totalPages}`,
      ``,
      `EXACT CONTENT PER A4 PAGE:`,
      ...pageBlocks,
    ].join("\n");
  }, [
    groupedSections,
    activeCategories.length,
    totalDishes,
    totalCombos,
    computedPages,
    restaurantName,
    restaurantTagline,
    restaurantPhone,
    restaurantCity,
    scope,
  ]);

  const handleCopy = async () => {
    try {
      await navigator.clipboard.writeText(promptText);
      setCopied(true);
      toast.success("Menu card prompt copied to clipboard.");
      setTimeout(() => setCopied(false), 2000);
    } catch {
      toast.error("Unable to copy prompt. Please select and copy manually.");
    }
  };

  return (
    <Modal isOpen={isOpen} onClose={onClose} title="AI Menu Card Prompt" size="lg">
      <div className="space-y-4">
        {/* Restaurant + Summary Counts */}
        <div className="space-y-3">
          <div className="flex flex-wrap items-center justify-between gap-2 text-xs">
            <span className="text-secondary">
              Page 1 title: <strong className="font-medium text-theme">{restaurantName}</strong>
            </span>
            <span className="font-mono-tabular text-secondary">
              A4 Poster (210 × 297 mm) · <strong className="font-medium text-theme">{computedPages}</strong> {computedPages === 1 ? "page" : "pages"}
            </span>
          </div>

          <div className="grid grid-cols-2 sm:grid-cols-4 border border-theme rounded-xl divide-y sm:divide-y-0 sm:divide-x divide-theme-faded bg-surface">
            <div className="p-3">
              <p className="text-[11px] text-secondary">Menu entries</p>
              <p className="text-lg font-medium font-mono-tabular text-theme mt-0.5">{totalEntries}</p>
            </div>
            <div className="p-3">
              <p className="text-[11px] text-secondary">Categories</p>
              <p className="text-lg font-medium font-mono-tabular text-theme mt-0.5">{activeCategories.length}</p>
            </div>
            <div className="p-3">
              <p className="text-[11px] text-secondary">Dishes</p>
              <p className="text-lg font-medium font-mono-tabular text-theme mt-0.5">{totalDishes}</p>
            </div>
            <div className="p-3">
              <p className="text-[11px] text-secondary">Combos</p>
              <p className="text-lg font-medium font-mono-tabular text-theme mt-0.5">{totalCombos}</p>
            </div>
          </div>
        </div>

        {/* Scope & Full-Page Layout Controls */}
        <div className="pt-4 border-t border-theme-faded flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div className="flex items-center gap-1.5 flex-wrap">
            {SCOPE_OPTIONS.map((opt) => (
              <button
                key={opt.id}
                type="button"
                onClick={() => setScope(opt.id)}
                className={`h-8 px-3 rounded-lg text-xs font-medium border transition-colors cursor-pointer whitespace-nowrap ${
                  scope === opt.id
                    ? "bg-primary text-white border-primary"
                    : "bg-surface text-secondary border-theme hover:text-theme hover:bg-surface-raised"
                }`}
              >
                {opt.label}
              </button>
            ))}
          </div>

          <div className="flex items-center gap-2 shrink-0">
            <label htmlFor="a4-pages-select" className="text-xs text-secondary whitespace-nowrap">
              Page fill:
            </label>
            <select
              id="a4-pages-select"
              value={pageMode}
              onChange={(e) => setPageMode(e.target.value)}
              className="h-8 px-2.5 text-xs rounded-lg border border-theme bg-surface text-theme focus:outline-none focus:border-primary"
            >
              {PAGE_COUNT_OPTIONS.map((opt) => (
                <option key={opt.value} value={opt.value}>
                  {opt.label}
                </option>
              ))}
            </select>
          </div>
        </div>

        {/* Generated Prompt Output */}
        <div className="space-y-1.5">
          <div className="flex items-center justify-between gap-2">
            <label htmlFor="ai-menu-prompt-textarea" className="text-xs font-medium text-theme flex items-center gap-1.5">
              <FileText size={14} strokeWidth={1.5} className="text-primary shrink-0" />
              <span>Ready-to-use menu poster prompt</span>
            </label>
            <span className="text-[11px] font-mono-tabular text-muted">
              {promptText.length} chars
            </span>
          </div>
          <textarea
            id="ai-menu-prompt-textarea"
            readOnly
            rows={12}
            value={promptText}
            className="w-full p-3 text-xs font-mono-tabular leading-relaxed rounded-xl border border-theme bg-surface-raised text-theme focus:outline-none focus:border-primary resize-y"
          />
        </div>

        {/* Actions */}
        <div className="flex flex-col-reverse sm:flex-row justify-end gap-2.5 pt-2 border-t border-theme-faded">
          <Button variant="secondary" onClick={onClose} className="w-full sm:w-auto whitespace-nowrap">
            Close
          </Button>
          <Button onClick={handleCopy} disabled={totalEntries === 0} className="w-full sm:w-auto whitespace-nowrap">
            {copied ? <Check size={15} strokeWidth={1.5} /> : <Copy size={15} strokeWidth={1.5} />}
            <span>{copied ? "Copied prompt" : "Copy prompt"}</span>
          </Button>
        </div>
      </div>
    </Modal>
  );
}
