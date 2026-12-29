import { useMemo } from "react";
import { useSearchParams } from "react-router-dom";
import { toast } from "sonner";
import { useWebsiteStore } from "../../../store/websiteStore";
import SubdomainSettings from "./SubdomainSettings";
import SectionCard from "./SectionCard";
import HeroEditor from "./editors/HeroEditor";
import AboutEditor from "./editors/AboutEditor";
import MenuEditor from "./editors/MenuEditor";
import OffersEditor from "./editors/OffersEditor";
import GalleryEditor from "./editors/GalleryEditor";
import MapEditor from "./editors/MapEditor";
import InquiryEditor from "./editors/InquiryEditor";
import FooterEditor from "./editors/FooterEditor";
import ReviewsEditor from "./editors/ReviewsEditor";
import GoogleReviewEditor from "./editors/GoogleReviewEditor";
import HoursEditor from "./editors/HoursEditor";

const EDITORS = {
  hero: HeroEditor,
  about: AboutEditor,
  menu: MenuEditor,
  offers: OffersEditor,
  googleReview: GoogleReviewEditor,
  gallery: GalleryEditor,
  reviews: ReviewsEditor,
  hours: HoursEditor,
  map: MapEditor,
  inquiry: InquiryEditor,
  footer: FooterEditor
};

export default function WebsiteBuilder() {
  const { sections, updateSection } = useWebsiteStore();
  const [searchParams, setSearchParams] = useSearchParams();
  const editingId = searchParams.get("section") || searchParams.get("edit") || null;

  const sortedSections = useMemo(
    () =>
      [...sections]
        .filter((s) => s.id !== "googleReview" && s.type !== "googleReview")
        .sort((a, b) => a.order - b.order),
    [sections]
  );
  const editingSection = sections.find((s) => s.id === editingId) ?? null;

  const handleStartEdit = (sectionId) => {
    setSearchParams((prev) => {
      const next = new URLSearchParams(prev);
      next.set("section", sectionId);
      return next;
    });
  };

  const handleCancelEdit = () => {
    setSearchParams((prev) => {
      const next = new URLSearchParams(prev);
      next.delete("section");
      next.delete("edit");
      return next;
    });
  };

  const handleSaveSection = async (content, extra) => {
    if (!editingSection) return;
    try {
      await updateSection(editingSection.id, content, extra);
      toast.success(`${editingSection.title} saved`);
      handleCancelEdit();
    } catch (err) {
      toast.error(err?.response?.data?.message || `Failed to save ${editingSection.title}. Please try again.`);
    }
  };

  // Editing a section takes over the builder; Back or Cancel returns to the list.
  if (editingSection) {
    const Editor = EDITORS[editingSection.type];
    if (Editor) {
      return (
        <div className="relative flex-1 min-h-0 flex flex-col bg-surface border border-theme rounded-2xl lg:overflow-hidden">
          <div className="relative flex-1 min-h-0 lg:overflow-y-auto p-4 sm:p-6">
            <Editor
              key={editingSection._id || editingSection.id}
              section={editingSection}
              onSave={handleSaveSection}
              onCancel={handleCancelEdit}
            />
          </div>
        </div>
      );
    }
  }

  return (
    <div className="relative flex-1 min-h-0 lg:overflow-y-auto pr-1 space-y-5">
      <SubdomainSettings />

      <div className="space-y-3 pb-1">
        <div>
          <h2 className="text-[15px] font-semibold text-theme">Website sections</h2>
          <p className="text-xs text-secondary">Turn sections on or off and edit their content</p>
        </div>
        <div className="bg-surface border border-theme rounded-2xl divide-y divide-theme-faded overflow-hidden">
          {sortedSections.map((section) => (
            <SectionCard
              key={section.id}
              section={section}
              onEdit={(s) => handleStartEdit(s.id)}
            />
          ))}
        </div>
      </div>
    </div>
  );
}
