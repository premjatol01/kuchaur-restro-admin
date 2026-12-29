import { useState, useEffect } from "react";
import { Globe, MessageSquare, Copy, Check, Eye, ExternalLink, AlertCircle } from "lucide-react";
import { toast } from "sonner";
import { useWebsiteStore } from "../../store/websiteStore";
import { useMenuStore } from "../../store/menuStore";
import Button from "../../components/ui/Button";
import PublishConfirmModal from "./modals/PublishConfirmModal";
import { MAIN_WEBSITE_DOMAIN, getRestaurantUrl } from "./utils/constants";
import WebsiteBuilder from "./components/WebsiteBuilder";
import InquiryList from "./components/InquiryList";
import FeatureLockedScreen from "../../components/FeatureLockedScreen";
import { useSubscriptionPlan } from "../../hooks/useSubscriptionPlan";

export default function WebsitePage() {
  const { hasFeature, isInitialLoading } = useSubscriptionPlan();

  if (isInitialLoading) {
    return (
      <div className="flex-1 flex items-center justify-center min-h-[300px]">
        <div className="w-8 h-8 rounded-full border-2 border-primary border-t-transparent animate-spin" />
      </div>
    );
  }

  if (!hasFeature("website")) {
    return (
      <FeatureLockedScreen
        featureKey="website"
        title="Branded Restaurant Website & Subdomain"
      />
    );
  }

  const [activeTab, setActiveTab] = useState("builder");
  const { websiteStatus, hasDraft, restaurantSlug, publishWebsite, unpublishWebsite, loadProfile, loading, error, restaurantId } = useWebsiteStore();
  const [copied, setCopied] = useState(false);
  const [showPublishConfirm, setShowPublishConfirm] = useState(false);

  useEffect(() => {
    loadProfile();
    useMenuStore.getState().fetchMenuData();
  }, [activeTab, loadProfile]);

  if (loading && !restaurantId) {
    return (
      <div className="flex-1 flex flex-col items-center justify-center p-12 text-center h-[calc(100vh-7rem)]">
        <div className="inline-block w-7 h-7 border-2 border-primary border-t-transparent rounded-full animate-spin mb-3" />
        <p className="text-sm text-secondary">Loading website settings...</p>
      </div>
    );
  }

  if (error && !restaurantId) {
    return (
      <div className="p-5 rounded-2xl bg-surface border border-theme text-[#dc2626] text-sm flex items-center justify-between gap-4">
        <span className="flex items-center gap-2 font-medium">
          <AlertCircle size={18} strokeWidth={1.5} /> {error}
        </span>
        <button
          type="button"
          onClick={() => loadProfile(true)}
          className="px-3.5 py-1.5 rounded-lg bg-[#dc2626] hover:bg-[#b91c1c] text-white text-xs font-medium shrink-0 cursor-pointer transition-colors"
        >
          Retry
        </button>
      </div>
    );
  }

  const websiteUrl = restaurantSlug
    ? getRestaurantUrl(restaurantSlug)
    : "(no subdomain set)";

  const handleCopyUrl = () => {
    if (!restaurantSlug) return;
    navigator.clipboard.writeText(websiteUrl);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  };

  const handlePreview = () => {
    if (!restaurantSlug) {
      toast.error("Please add and save a website subdomain first.");
      return;
    }
    const previewUrl = getRestaurantUrl(restaurantSlug, "preview");
    window.open(previewUrl, "_blank");
  };

  const handlePublish = async () => {
    if (!restaurantSlug || !restaurantSlug.trim()) {
      toast.error("Please add and save a website subdomain before publishing.");
      setShowPublishConfirm(false);
      return;
    }
    try {
      await publishWebsite();
      toast.success("Website published successfully! All changes are now live.");
    } catch (err) {
      toast.error(err?.response?.data?.message || "Failed to publish website. Please try again.");
    }
    setShowPublishConfirm(false);
  };

  const handleUnpublish = async () => {
    try {
      await unpublishWebsite();
      toast.success("Website unpublished. It is no longer accessible publicly.");
    } catch {
      toast.error("Failed to unpublish website. Please try again.");
    }
  };

  return (
    <div
      className={
        activeTab === "inquiries"
          ? "flex flex-col min-h-[calc(100dvh-7rem)] lg:h-[calc(100dvh-7rem)] space-y-3.5 lg:overflow-hidden"
          : "space-y-4"
      }
    >
      {/* Status Card */}
      <div className="flex-none bg-surface border border-theme rounded-2xl p-4 sm:p-5">
        <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4">
          <div className="space-y-2">
            <div className="flex items-center gap-2 flex-wrap">
              <span className="text-xs font-medium text-secondary">Website status</span>
              <span className={`inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-md text-xs font-medium ${websiteStatus === "published"
                ? "bg-emerald-500/10 text-[#16a34a]"
                : "bg-amber-500/10 text-[#c27803]"
                }`}>
                <span className={`w-1.5 h-1.5 rounded-full ${websiteStatus === "published" ? "bg-[#16a34a]" : "bg-[#c27803]"
                  }`} />
                {websiteStatus === "published" ? "Published" : "Draft"}
              </span>
              {hasDraft && (
                <span className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-md text-xs font-medium bg-primary-light text-primary">
                  <span className="w-1.5 h-1.5 rounded-full bg-primary" />
                  Unpublished changes
                </span>
              )}
            </div>
            <div className="flex items-center gap-2 flex-wrap">
              <span className="text-xs text-secondary">Website URL</span>
              <code className="text-xs font-mono-tabular text-theme bg-surface-raised border border-theme px-2.5 py-1 rounded-lg break-all max-w-full">{websiteUrl}</code>
              {restaurantSlug && (
                <>
                  <button
                    onClick={handleCopyUrl}
                    className="p-1.5 text-secondary hover:text-theme hover:bg-surface-raised rounded-lg transition-colors cursor-pointer"
                    title="Copy URL"
                  >
                    {copied ? <Check size={14} className="text-[#16a34a]" /> : <Copy size={14} />}
                  </button>
                  <a
                    href={websiteUrl}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="p-1.5 text-secondary hover:text-theme hover:bg-surface-raised rounded-lg transition-colors"
                    title="Open live website"
                  >
                    <ExternalLink size={14} />
                  </a>
                </>
              )}
            </div>
          </div>
          <div className="flex items-center flex-wrap gap-2">
            <Button
              variant="secondary"
              size="sm"
              onClick={handlePreview}
              disabled={!restaurantSlug}
              title={!restaurantSlug ? "Set a subdomain first" : "Preview your draft changes"}
            >
              <Eye size={14} />
              Preview
            </Button>
            {websiteStatus === "published" && !hasDraft ? (
              <Button variant="secondary" size="sm" onClick={handleUnpublish}>
                Unpublish
              </Button>
            ) : (
              <Button
                size="sm"
                onClick={() => {
                  if (!restaurantSlug || !restaurantSlug.trim()) {
                    toast.error("Please add and save a website subdomain before publishing.");
                    return;
                  }
                  setShowPublishConfirm(true);
                }}
              >
                {hasDraft ? "Publish Changes" : "Publish Website"}
              </Button>
            )}
            {websiteStatus === "published" && hasDraft && (
              <Button variant="secondary" size="sm" onClick={handleUnpublish}>
                Unpublish
              </Button>
            )}
          </div>
        </div>
      </div>

      {/* Tabs */}
      <div className="flex-none flex overflow-x-auto scrollbar-none gap-1 bg-surface-raised border border-theme p-1 rounded-xl w-full sm:w-fit">
        <button
          onClick={() => setActiveTab("builder")}
          className={`flex items-center gap-2 px-3.5 py-1.5 text-[13px] font-medium rounded-lg transition-colors cursor-pointer ${activeTab === "builder"
            ? "bg-surface text-theme border border-theme"
            : "text-secondary hover:text-theme"
            }`}
        >
          <Globe size={15} strokeWidth={1.5} />
          Builder
        </button>
        <button
          onClick={() => setActiveTab("inquiries")}
          className={`flex items-center gap-2 px-3.5 py-1.5 text-[13px] font-medium rounded-lg transition-colors cursor-pointer ${activeTab === "inquiries"
            ? "bg-surface text-theme border border-theme"
            : "text-secondary hover:text-theme"
            }`}
        >
          <MessageSquare size={15} strokeWidth={1.5} />
          Inquiries
        </button>
      </div>

      {/* Content */}
      {activeTab === "builder" ? (
        <WebsiteBuilder />
      ) : (
        <InquiryList />
      )}

      {/* Publish Confirmation Modal */}
      <PublishConfirmModal
        open={showPublishConfirm}
        onClose={() => setShowPublishConfirm(false)}
        onConfirm={handlePublish}
        websiteUrl={websiteUrl}
      />
    </div>
  );
}
