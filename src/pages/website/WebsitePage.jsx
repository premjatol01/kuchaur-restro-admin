import { useState, useEffect } from "react";
import { useSearchParams } from "react-router-dom";
import { Globe, MessageSquare, Eye, AlertCircle } from "lucide-react";
import { toast } from "sonner";
import { useWebsiteStore } from "../../store/websiteStore";
import { useMenuStore } from "../../store/menuStore";
import { useProfileStore } from "../../store/profileStore";
import { connectAdminSocket } from "../../services/socket";
import { useAsyncAction } from "../../utils/useAsyncAction";
import Button from "../../components/ui/Button";
import PublishConfirmModal from "./modals/PublishConfirmModal";
import { MAIN_WEBSITE_DOMAIN, getRestaurantUrl } from "./utils/constants";
import WebsiteBuilder from "./components/WebsiteBuilder";
import InquiryList from "./components/InquiryList";
import FeatureLockedScreen from "../../components/FeatureLockedScreen";
import { useSubscriptionPlan } from "../../hooks/useSubscriptionPlan";

export default function WebsitePage() {
  const { hasFeature, isInitialLoading } = useSubscriptionPlan();
  const [searchParams, setSearchParams] = useSearchParams();
  const {
    websiteStatus,
    hasDraft,
    restaurantSlug,
    publishWebsite,
    unpublishWebsite,
    loadProfile,
    loadInquiryStats,
    receiveInquiry,
    inquiryStats,
    loading,
    error,
    restaurantId,
  } = useWebsiteStore();
  const showInquiryDot = (inquiryStats?.new || 0) > 0;
  const [showPublishConfirm, setShowPublishConfirm] = useState(false);
  const { isBusy, run } = useAsyncAction();

  const tabParam = searchParams.get("tab");
  const activeTab = tabParam === "inquiries" ? "inquiries" : "builder";
  const websiteEnabled = hasFeature("website");

  useEffect(() => {
    if (!tabParam) {
      setSearchParams(
        (prev) => {
          const next = new URLSearchParams(prev);
          next.set("tab", "builder");
          return next;
        },
        { replace: true }
      );
    }
  }, [tabParam, setSearchParams]);

  useEffect(() => {
    if (!isInitialLoading && websiteEnabled) {
      loadProfile();
      loadInquiryStats();
      useMenuStore.getState().fetchMenuData();
    }
  }, [activeTab, loadProfile, loadInquiryStats, isInitialLoading, websiteEnabled]);

  useEffect(() => {
    if (isInitialLoading || !websiteEnabled) return undefined;
    let isMounted = true;
    let cleanupSocket = null;

    const setupSocket = async () => {
      let rId = useProfileStore.getState().profile?._id || restaurantId;
      if (!rId) {
        await useProfileStore.getState().fetchProfile();
        rId = useProfileStore.getState().profile?._id;
      }
      if (!isMounted || !rId) return;

      cleanupSocket = connectAdminSocket(rId, {
        onInquiryCreated: (data) => {
          if (data?.inquiry) {
            receiveInquiry(data.inquiry);
          } else {
            loadInquiryStats();
          }
        },
      });
    };

    setupSocket();
    return () => {
      isMounted = false;
      if (cleanupSocket) cleanupSocket();
    };
  }, [isInitialLoading, websiteEnabled, restaurantId, receiveInquiry, loadInquiryStats]);

  const handleTabChange = (nextTab) => {
    setSearchParams((prev) => {
      const next = new URLSearchParams(prev);
      next.set("tab", nextTab);
      if (nextTab === "inquiries") {
        next.delete("section");
        next.delete("edit");
      }
      return next;
    });
  };

  if (isInitialLoading) {
    return (
      <div className="flex-1 flex items-center justify-center min-h-[300px]">
        <div className="w-8 h-8 rounded-full border-2 border-primary border-t-transparent animate-spin" />
      </div>
    );
  }

  if (!websiteEnabled) {
    return (
      <FeatureLockedScreen
        featureKey="website"
        title="Branded Restaurant Website & Subdomain"
      />
    );
  }

  if (loading && !restaurantId) {
    return (
      <div className="flex-1 flex flex-col items-center justify-center p-12 text-center min-h-[calc(100dvh-8.25rem)] lg:h-[calc(100dvh-8.25rem)]">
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
        <Button
          size="sm"
          variant="danger"
          loading={loading}
          onClick={() => loadProfile(true)}
          className="shrink-0"
        >
          Retry
        </Button>
      </div>
    );
  }

  const websiteUrl = restaurantSlug
    ? getRestaurantUrl(restaurantSlug)
    : "(no subdomain set)";

  const handlePreview = () => {
    if (!restaurantSlug) {
      toast.error("Please add and save a website subdomain first.");
      return;
    }
    const previewUrl = getRestaurantUrl(restaurantSlug, "preview");
    window.open(previewUrl, "_blank");
  };

  const handlePublish = () => {
    if (!restaurantSlug || !restaurantSlug.trim()) {
      toast.error("Please add and save a website subdomain before publishing.");
      setShowPublishConfirm(false);
      return;
    }
    return run("publish", async () => {
      try {
        await publishWebsite();
        toast.success("Website published successfully! All changes are now live.");
      } catch (err) {
        toast.error(err?.response?.data?.message || "Failed to publish website. Please try again.");
      }
      setShowPublishConfirm(false);
    });
  };

  const handleUnpublish = () =>
    run("unpublish", async () => {
      try {
        await unpublishWebsite();
        toast.success("Website unpublished. It is no longer accessible publicly.");
      } catch {
        toast.error("Failed to unpublish website. Please try again.");
      }
    });

  return (
    <div className="flex flex-col flex-1 min-h-0 space-y-3.5 lg:overflow-hidden">
      {/* Top Row: Builder / Inquiries Tabs (Left) + Preview / Publish Actions (Right on Builder) */}
      <div className="flex-none flex flex-col sm:flex-row sm:items-center justify-between gap-2.5">
        <div className="flex overflow-x-auto scrollbar-none gap-2" role="tablist">
          <button
            type="button"
            role="tab"
            aria-selected={activeTab === "builder"}
            onClick={() => handleTabChange("builder")}
            className={`inline-flex items-center gap-2 h-9 px-3.5 text-xs sm:text-sm font-medium rounded-xl border transition-colors cursor-pointer whitespace-nowrap shrink-0 ${
              activeTab === "builder"
                ? "bg-primary text-white border-primary"
                : "bg-surface text-secondary border-theme hover:text-theme hover:bg-surface-raised"
            }`}
          >
            <Globe size={15} strokeWidth={1.5} />
            <span>Builder</span>
          </button>
          <button
            type="button"
            role="tab"
            aria-selected={activeTab === "inquiries"}
            onClick={() => handleTabChange("inquiries")}
            className={`inline-flex items-center gap-2 h-9 px-3.5 text-xs sm:text-sm font-medium rounded-xl border transition-colors cursor-pointer whitespace-nowrap shrink-0 ${
              activeTab === "inquiries"
                ? "bg-primary text-white border-primary"
                : "bg-surface text-secondary border-theme hover:text-theme hover:bg-surface-raised"
            }`}
          >
            <MessageSquare size={15} strokeWidth={1.5} />
            <span>Inquiries</span>
            {showInquiryDot && (
              <span
                aria-label="New inquiries"
                className={`w-2 h-2 rounded-full shrink-0 ${
                  activeTab === "inquiries" ? "bg-[#ef4444] ring-1 ring-white" : "bg-[#dc2626]"
                }`}
              />
            )}
          </button>
        </div>

        {activeTab === "builder" && (
          <div className="flex flex-wrap items-center gap-2 shrink-0">
            <Button
              variant="secondary"
              size="sm"
              onClick={handlePreview}
              disabled={!restaurantSlug}
              title={!restaurantSlug ? "Set a subdomain first" : "Preview your draft changes"}
            >
              <Eye size={14} strokeWidth={1.5} />
              <span>Preview</span>
            </Button>
            {websiteStatus === "published" && !hasDraft ? (
              <Button variant="secondary" size="sm" loading={isBusy("unpublish")} disabled={isBusy()} onClick={handleUnpublish}>
                Unpublish
              </Button>
            ) : (
              <Button
                size="sm"
                disabled={isBusy()}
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
              <Button variant="secondary" size="sm" loading={isBusy("unpublish")} disabled={isBusy()} onClick={handleUnpublish}>
                Unpublish
              </Button>
            )}
          </div>
        )}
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
        loading={isBusy("publish")}
        onClose={() => !isBusy("publish") && setShowPublishConfirm(false)}
        onConfirm={handlePublish}
        websiteUrl={websiteUrl}
      />
    </div>
  );
}
