import { useMemo } from "react";
import {
  Images,
  Info,
  LayoutTemplate,
  MapPin,
  MessageSquare,
  Pencil,
  Tag,
  UtensilsCrossed,
  PanelBottom,
  Star
} from "lucide-react";
import { useWebsiteStore } from "../../../store/websiteStore";
import { useProfileStore } from "../../../store/profileStore";
import { useMenuItems } from "../hooks/useMenuItems";
import { normalizeField } from "../utils/validation";
import { checkboxClass } from "./shared/fieldStyles";
import { getImageUrl } from "../../../utils/getImageUrl";

const SECTION_ICONS = {
  hero: LayoutTemplate,
  about: Info,
  menu: UtensilsCrossed,
  offers: Tag,
  googleReview: Star,
  gallery: Images,
  reviews: Star,
  map: MapPin,
  inquiry: MessageSquare,
  footer: PanelBottom
};

const plural = (count, one, many) => `${count} ${count === 1 ? one : many}`;

// A short status line under the section name, so admins can see what is configured at a glance.
function getSectionMeta(section, popularCount, profileCover) {
  const c = section.content || {};
  switch (section.type) {
    case "hero": {
      const hasImage = Boolean(c.imageUrl || profileCover);
      return hasImage ? "Cover image synced" : "No image yet";
    }
    case "about":
      return c.imageUrl ? "Image added" : "No image yet";
    case "menu":
      return `${plural(popularCount, "popular dish", "popular dishes")} from Menu`;
    case "offers":
      return "Current offers & promotions";
    case "googleReview":
      return c.googleReviewLink ? "Google review link configured" : "Google review link not set";
    case "gallery":
      return plural(c.images?.length ?? 0, "image", "images");
    case "reviews":
      return c.googleReviewLink
        ? "Guest reviews & Google Review button"
        : "Guest reviews & ratings";
    case "map": {
      const place = [c.location?.city, c.location?.state].filter(Boolean).join(", ");
      return place || "Location not set";
    }
    case "inquiry": {
      const shown = Object.values(c.fields ?? {}).filter((f) => normalizeField(f).enabled).length;
      return plural(shown, "field", "fields");
    }
    case "footer": {
      const linkCount = (c.sectionLinks ?? []).filter((l) => l.enabled).length;
      const socialCount = Object.values(c.socialLinks ?? {}).filter(Boolean).length;
      return `${plural(linkCount, "link", "links")} · ${plural(socialCount, "social profile", "social profiles")}`;
    }
    default:
      return "";
  }
}

export default function SectionCard({ section, onEdit }) {
  const toggleSection = useWebsiteStore((s) => s.toggleSection);
  const profileCover = useProfileStore((s) => s.profile?.coverImage);
  const { items } = useMenuItems();
  const availableItems = useMemo(() => items.filter((i) => i.isAvailable), [items]);

  const heroImage = section.type === "hero" ? (section.content?.imageUrl || profileCover) : null;

  const popularCount = useMemo(() => {
    if (section.content?.popularItemIds && Array.isArray(section.content.popularItemIds) && section.content.popularItemIds.length > 0) {
      return section.content.popularItemIds.filter((id) => availableItems.some((i) => i.id === id)).length;
    }
    return availableItems.filter((i) => i.isPopular).length;
  }, [section.content?.popularItemIds, availableItems]);

  const Icon = SECTION_ICONS[section.type] ?? Info;
  const meta = getSectionMeta(section, popularCount, profileCover);

  return (
    <div className={`p-4 transition-colors hover:bg-surface-raised/50 ${section.enabled ? "" : "opacity-60"}`}>
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div className="flex items-center gap-3 min-w-0 flex-1">
          <div className="w-9 h-9 rounded-lg bg-surface-raised text-secondary shrink-0 flex items-center justify-center overflow-hidden border border-theme">
            {heroImage ? (
              <img
                src={getImageUrl(heroImage)}
                alt="Hero thumbnail"
                className="w-full h-full object-cover"
              />
            ) : (
              <Icon size={16} strokeWidth={1.5} />
            )}
          </div>
          <div className="min-w-0 flex-1">
            <h3 className="font-medium text-theme text-sm">{section.title}</h3>
            <p className="text-xs text-secondary truncate">
              {section.description}
              {meta && <span> &middot; {meta}</span>}
            </p>
          </div>
        </div>
        <div className="flex items-center justify-between sm:justify-end gap-3 pl-12 sm:pl-0 shrink-0">
          <label className="flex items-center gap-2 text-xs font-medium cursor-pointer">
            <input
              type="checkbox"
              checked={section.enabled}
              onChange={() => toggleSection(section.id)}
              className={checkboxClass}
            />
            <span className="text-secondary">Enabled</span>
          </label>
          <button
            type="button"
            onClick={() => onEdit(section)}
            className="inline-flex items-center gap-1.5 px-2.5 py-1.5 text-xs font-medium text-secondary hover:text-theme hover:bg-surface-raised rounded-lg border border-transparent hover:border-theme transition-colors cursor-pointer"
            title="Edit section"
            aria-label={`Edit ${section.title}`}
          >
            <Pencil size={14} strokeWidth={1.5} />
            <span className="sm:sr-only">Edit</span>
          </button>
        </div>
      </div>
    </div>
  );
}
