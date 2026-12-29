import { useEffect, useMemo, useState } from "react";
import { Check, Copy, FileText } from "lucide-react";
import { toast } from "sonner";
import Modal from "../../../components/ui/Modal";
import Button from "../../../components/ui/Button";
import { useMenuStore } from "../../../store/menuStore";
import { useProfileStore } from "../../../store/profileStore";

const SCOPE_OPTIONS = [
  { id: "all", label: "All menu entries" },
  { id: "missing", label: "Missing images only" },
];

const PER_PAGE_OPTIONS = [
  { value: 6, label: "6 / A4 page (2×3)" },
  { value: 9, label: "9 / A4 page (3×3)" },
  { value: 12, label: "12 / A4 page (3×4)" },
];

function hasImage(entry) {
  return Boolean(entry?.image || entry?.imageUrl);
}

export default function MenuPromptModal({ isOpen, onClose }) {
  const { categories, menuItems, combos } = useMenuStore();
  const profile = useProfileStore((state) => state.profile);
  const fetchProfile = useProfileStore((state) => state.fetchProfile);

  const [scope, setScope] = useState("all");
  const [perPage, setPerPage] = useState(9);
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

  const { targetCategories, targetItems, targetCombos } = useMemo(() => {
    const filterFn = (entry) => (scope === "missing" ? !hasImage(entry) : true);
    return {
      targetCategories: categories.filter(filterFn),
      targetItems: menuItems.filter(filterFn),
      targetCombos: combos.filter(filterFn),
    };
  }, [categories, menuItems, combos, scope]);

  const totalImages = targetCategories.length + targetItems.length + targetCombos.length;
  const totalPages = totalImages > 0 ? Math.ceil(totalImages / perPage) : 1;

  const promptText = useMemo(() => {
    const categoryNameById = new Map(categories.map((c) => [c.id, c.name]));
    const itemNameById = new Map(menuItems.map((i) => [i.id, i.name]));

    const orderedEntries = [
      ...targetCategories.map((c) => ({
        section: "Category",
        label: c.name,
        detail: c.description?.trim() ? c.description.trim().slice(0, 90) : "Category showcase photo",
      })),
      ...targetItems.map((item) => {
        const catName = categoryNameById.get(item.categoryId);
        const parts = [];
        if (catName) parts.push(`Category: ${catName}`);
        if (item.description?.trim()) parts.push(item.description.trim().slice(0, 90));
        return {
          section: "Menu Item",
          label: item.name,
          detail: parts.join(" · ") || "Signature plated dish photo",
        };
      }),
      ...targetCombos.map((combo) => {
        const included = (combo.itemIds || [])
          .map((id) => itemNameById.get(id))
          .filter(Boolean)
          .join(" + ");
        return {
          section: "Combo",
          label: combo.name,
          detail: included ? `Includes: ${included}` : "Combo meal spread photo",
        };
      }),
    ];

    if (orderedEntries.length === 0) {
      return `No ${scope === "missing" ? "missing-image " : ""}categories, menu items, or combos were found for "${restaurantName}". Add items or switch to "All menu entries".`;
    }

    const cols = perPage === 6 ? 2 : 3;
    const rows = perPage / cols;
    const pageBlocks = [];
    for (let p = 0; p < totalPages; p += 1) {
      const slice = orderedEntries.slice(p * perPage, (p + 1) * perPage);
      const isFirst = p === 0;
      const pageLines = slice.map((entry, idx) => {
        const globalIndex = p * perPage + idx + 1;
        return `  ${globalIndex}. [${entry.section}] ${entry.label} — ${entry.detail}`;
      });
      pageBlocks.push(
        `A4 Page ${p + 1} of ${totalPages}${isFirst ? ` (Header banner at top: "${restaurantName}")` : ""}:\n${pageLines.join("\n")}`
      );
    }

    return [
      `Create print-ready A4 sheets (210 × 297 mm, vertical A4 portrait, 300 DPI) of realistic commercial food photography tiles for "${restaurantName}".`,
      ``,
      `IMAGE SUMMARY & A4 SHEET COUNT:`,
      `- Restaurant Name on First Page (Page 1): "${restaurantName}"`,
      `- Total Images to Generate: ${totalImages} images (${targetCategories.length} Categories + ${targetItems.length} Menu Items + ${targetCombos.length} Combos)`,
      `- Layout: ${perPage} equal square food photo tiles per A4 page (${cols} columns × ${rows} rows), across ${totalPages} A4 page(s).`,
      ``,
      `VISUAL & LAYOUT RULES:`,
      `- On Page 1 ONLY, place a clean, balanced title header at the top showing "${restaurantName}" before the first row of tiles.`,
      `- Use consistent 45-degree editorial food photography, soft natural studio lighting, warm appetizing styling, clean ceramic tableware, and subtle neutral backgrounds so every tile looks cohesive.`,
      `- Keep clean white cut margins between tiles and show only the exact item title neatly below each tile (no watermarks, no random text, no distorted typography).`,
      ``,
      `ITEMIZED A4 PAGE BREAKDOWN:`,
      ...pageBlocks,
    ].join("\n");
  }, [
    categories,
    menuItems,
    combos,
    targetCategories,
    targetItems,
    targetCombos,
    totalImages,
    totalPages,
    perPage,
    restaurantName,
    scope,
  ]);

  const handleCopy = async () => {
    try {
      await navigator.clipboard.writeText(promptText);
      setCopied(true);
      toast.success("AI image prompt copied to clipboard.");
      setTimeout(() => setCopied(false), 2000);
    } catch {
      toast.error("Unable to copy prompt. Please select and copy manually.");
    }
  };

  return (
    <Modal isOpen={isOpen} onClose={onClose} title="AI Menu Image Prompt" size="lg">
      <div className="space-y-5">
        {/* Restaurant + Summary Counts */}
        <div className="space-y-3">
          <div className="flex flex-wrap items-center justify-between gap-2 text-xs">
            <span className="text-secondary">
              Page 1 title: <strong className="font-medium text-theme">{restaurantName}</strong>
            </span>
            <span className="font-mono-tabular text-secondary">
              A4 Portrait (210 × 297 mm) · <strong className="font-medium text-theme">{totalPages}</strong> {totalPages === 1 ? "page" : "pages"}
            </span>
          </div>

          <div className="grid grid-cols-2 sm:grid-cols-4 border border-theme rounded-xl divide-y sm:divide-y-0 sm:divide-x divide-theme bg-surface">
            <div className="p-3">
              <p className="text-[11px] text-secondary">Total images</p>
              <p className="text-lg font-medium font-mono-tabular text-theme mt-0.5">{totalImages}</p>
            </div>
            <div className="p-3">
              <p className="text-[11px] text-secondary">Menu items</p>
              <p className="text-lg font-medium font-mono-tabular text-theme mt-0.5">{targetItems.length}</p>
            </div>
            <div className="p-3">
              <p className="text-[11px] text-secondary">Categories</p>
              <p className="text-lg font-medium font-mono-tabular text-theme mt-0.5">{targetCategories.length}</p>
            </div>
            <div className="p-3">
              <p className="text-[11px] text-secondary">Combos</p>
              <p className="text-lg font-medium font-mono-tabular text-theme mt-0.5">{targetCombos.length}</p>
            </div>
          </div>
        </div>

        {/* Scope & Per-Page A4 Density */}
        <div className="pt-4 border-t border-theme flex flex-col sm:flex-row sm:items-center justify-between gap-3">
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
            <label htmlFor="a4-density-select" className="text-xs text-secondary whitespace-nowrap">
              A4 layout:
            </label>
            <select
              id="a4-density-select"
              value={perPage}
              onChange={(e) => setPerPage(Number(e.target.value))}
              className="h-8 px-2.5 text-xs rounded-lg border border-theme bg-surface text-theme focus:outline-none focus:border-primary"
            >
              {PER_PAGE_OPTIONS.map((opt) => (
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
              <span>Ready-to-use prompt</span>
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
        <div className="flex flex-col-reverse sm:flex-row justify-end gap-2.5 pt-2 border-t border-theme">
          <Button variant="secondary" onClick={onClose} className="w-full sm:w-auto">
            Close
          </Button>
          <Button onClick={handleCopy} disabled={totalImages === 0} className="w-full sm:w-auto">
            {copied ? <Check size={15} strokeWidth={1.5} /> : <Copy size={15} strokeWidth={1.5} />}
            <span>{copied ? "Copied prompt" : "Copy prompt"}</span>
          </Button>
        </div>
      </div>
    </Modal>
  );
}
