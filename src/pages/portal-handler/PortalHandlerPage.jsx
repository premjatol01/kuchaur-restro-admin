import { getRuntimeHostWithPort } from "../../utils/network";
import React, { useEffect, useState } from "react";
import { useSearchParams } from "react-router-dom";
import {
  Globe,
  Layers,
  Flame,
  Tag,
  Bell,
  ExternalLink,
  Save,
  Check,
  Copy,
  SlidersHorizontal,
  UploadCloud,
  Gamepad2,
  Lock,
} from "lucide-react";
import { toast } from "sonner";
import { usePortalHandlerStore } from "../../store/portalHandlerStore";
import { useSubscriptionPlan } from "../../hooks/useSubscriptionPlan";
import FeatureLockedScreen from "../../components/FeatureLockedScreen";
import TopCategoriesTab from "./components/TopCategoriesTab";
import BestSellingTab from "./components/BestSellingTab";
import PortalOffersTab from "./components/PortalOffersTab";
import SocialMediaTab from "./components/SocialMediaTab";
import RequestWaiterTab from "./components/RequestWaiterTab";
import TableGamesTab from "./components/TableGamesTab";
import OrderingOperationsTab from "./components/OrderingOperationsTab";
import Button from "../../components/ui/Button";
import { validatePortalBeforePublish } from "./utils/portalValidation";

const TABS = [
  { id: "categories", label: "Top 5 Categories", icon: Layers, badge: "5 Slots" },
  { id: "bestselling", label: "Best Selling Items", icon: Flame, badge: "Curated" },
  { id: "offers", label: "Offers Management", icon: Tag, badge: "Promos", featureKey: "offers_promos" },
  { id: "waiter", label: "Request Waiter Handler", icon: Bell, badge: "Service", featureKey: "waiter_request" },
  { id: "social", label: "Social Media & Wi-Fi", icon: Globe, badge: "Connect", featureKey: "social_campaign" },
  { id: "games", label: "Table Games", icon: Gamepad2, badge: "3 Games", featureKey: "table_games" },
  { id: "operations", label: "Ordering & Operations", icon: SlidersHorizontal, badge: "Controls" },
];

export default function PortalHandlerPage() {
  const { hasFeature, isInitialLoading } = useSubscriptionPlan();
  const {
    portalData,
    activeTab,
    setActiveTab,
    isDirty,
    saving,
    error,
    publishChanges,
    fetchPortalData,
  } = usePortalHandlerStore();

  const [searchParams, setSearchParams] = useSearchParams();
  const [copied, setCopied] = useState(false);

  // Load latest settings, categories, and bestsellers from backend on mount and tab switch
  useEffect(() => {
    fetchPortalData();
  }, [activeTab, fetchPortalData]);

  // Sync tab with URL search params (section=...) like RestaurantProfilePage
  const currentSection = searchParams.get("section") || activeTab || "categories";

  const handleTabChange = (tabId) => {
    setActiveTab(tabId);
    setSearchParams({ section: tabId });
  };

  const mainDomain =
    import.meta.env.VITE_MAIN_WEBSITE_DOMAIN ||
    import.meta.env.VITE_BASE_DOMAIN || getRuntimeHostWithPort(3000);
  const protocol = window.location.protocol === "https:" ? "https:" : "http:";
  const subdomain = portalData?.general?.subdomain || "spicegarden";

  const isPathMode =
    import.meta.env.VITE_ROUTING_MODE === "path" ||
    mainDomain.includes("vercel.app") ||
    mainDomain.includes("onrender.com");

  // Dummy table preview URL to test portal changes without a physical QR code table
  const previewPortalUrl = isPathMode
    ? `${protocol}//${mainDomain}/${subdomain}/menu/preview`
    : `${protocol}//${subdomain}.${mainDomain}/menu/preview`;

  const handleCopyUrl = () => {
    navigator.clipboard.writeText(previewPortalUrl);
    setCopied(true);
    toast.success("Portal preview URL copied to clipboard!");
    setTimeout(() => setCopied(false), 2000);
  };

  const handlePreviewPortal = () => {
    window.open(previewPortalUrl, "_blank");
  };

  const handlePublish = async () => {
    const err = validatePortalBeforePublish(portalData);
    if (err) {
      toast.error(err);
      return;
    }
    await publishChanges();
  };

  return (
    <div className="space-y-5">
      {error && (
        <div className="p-3 rounded-xl bg-surface border border-theme text-[#dc2626] text-xs flex items-center justify-between gap-3">
          <span className="font-medium">{error}</span>
          <button
            type="button"
            onClick={() => fetchPortalData(true)}
            className="px-3 py-1 rounded-lg bg-[#dc2626] hover:bg-[#b91c1c] text-white font-medium shrink-0 cursor-pointer"
          >
            Retry
          </button>
        </div>
      )}
      {/* Single Row Top Bar: Portal Preview URL + Action Buttons */}
      <div className="bg-surface rounded-2xl border border-theme px-4 py-3 flex flex-col lg:flex-row lg:items-center justify-between gap-3">
        {/* Left: Website / Portal URL */}
        <div className="flex items-center gap-2.5 min-w-0 flex-1">
          <div className="w-8 h-8 rounded-lg bg-surface-raised border border-theme text-secondary flex items-center justify-center shrink-0">
            <Globe size={16} strokeWidth={1.5} />
          </div>
          <div className="flex items-center gap-2 min-w-0 bg-surface-raised border border-theme px-3 py-1.5 rounded-lg flex-1 max-w-xl">
            <span className="text-[11px] font-medium text-secondary shrink-0">
              Preview URL
            </span>
            <span className="text-xs font-mono-tabular font-medium text-theme truncate min-w-0">
              {previewPortalUrl}
            </span>
            <button
              type="button"
              onClick={handleCopyUrl}
              title="Copy Portal Preview URL"
              className="p-1 rounded text-secondary hover:text-theme hover:bg-surface transition-colors cursor-pointer shrink-0 ml-auto"
            >
              {copied ? (
                <Check size={14} className="text-[#16a34a]" />
              ) : (
                <Copy size={14} />
              )}
            </button>
          </div>
          <span className="hidden sm:inline-flex items-center gap-1.5 px-2.5 py-1 rounded-md text-xs font-medium bg-emerald-500/10 text-[#16a34a] shrink-0 whitespace-nowrap">
            <span className="w-1.5 h-1.5 rounded-full bg-[#16a34a]" />
            Live
          </span>
        </div>

        {/* Right: Single Row Action Buttons */}
        <div className="flex flex-wrap sm:flex-nowrap items-center gap-2 w-full lg:w-auto shrink-0">
          <Button
            variant="secondary"
            size="sm"
            className="flex-1 sm:flex-initial"
            onClick={handlePreviewPortal}
            title="Preview live customer menu portal with dummy table"
          >
            <ExternalLink size={14} strokeWidth={1.5} />
            <span>Preview portal</span>
          </Button>

          <Button
            variant="primary"
            size="sm"
            className="flex-1 sm:flex-initial"
            loading={saving}
            disabled={saving}
            onClick={handlePublish}
          >
            {!saving && (isDirty ? <UploadCloud size={14} strokeWidth={1.5} /> : <Check size={14} strokeWidth={1.5} />)}
            <span>{isDirty ? "Publish changes" : "Published"}</span>
          </Button>
        </div>
      </div>

      {/* Main Section Tabs Layout */}
      <div className="flex flex-col lg:flex-row gap-4 lg:gap-5">
        {/* Horizontal Pill Strip on Mobile, Vertical Nav on Desktop */}
        <aside className="lg:w-64 flex-shrink-0">
          <nav className="bg-surface rounded-2xl border border-theme p-1.5 flex lg:flex-col overflow-x-auto scrollbar-none gap-1 lg:gap-0.5">
            {TABS.map(({ id, label, icon: Icon, badge, featureKey }) => {
              const isLocked = featureKey && !hasFeature(featureKey);
              const isCurrent = currentSection === id;
              return (
                <button
                  key={id}
                  onClick={() => handleTabChange(id)}
                  className={`shrink-0 lg:w-full flex items-center justify-between gap-2 text-left px-3 py-2 lg:py-2.5 rounded-xl text-xs lg:text-[13px] transition-colors cursor-pointer whitespace-nowrap ${
                    isCurrent
                      ? "bg-surface-raised text-theme font-medium"
                      : isLocked
                      ? "text-muted hover:bg-surface-raised/60"
                      : "text-secondary hover:text-theme hover:bg-surface-raised/60"
                  }`}
                >
                  <div className="flex items-center gap-2.5 min-w-0">
                    <Icon size={16} strokeWidth={1.5} className={`flex-shrink-0 ${isCurrent ? "text-primary" : ""}`} />
                    <span className="truncate">{label}</span>
                  </div>
                  {isLocked ? (
                    <span className="inline-flex items-center gap-1 text-[11px] font-medium px-1.5 py-0.5 rounded bg-amber-500/10 text-[#c27803] shrink-0">
                      <Lock size={10} /> Pro
                    </span>
                  ) : badge ? (
                    <span
                      className={`text-[11px] font-medium font-mono-tabular px-1.5 py-0.5 rounded-md shrink-0 ${
                        isCurrent
                          ? "bg-surface border border-theme text-theme"
                          : "bg-surface-raised text-secondary"
                      }`}
                    >
                      {badge}
                    </span>
                  ) : null}
                </button>
              );
            })}
          </nav>
        </aside>

        {/* Section Content */}
        <div className="flex-1 min-w-0">
          {currentSection === "categories" && <TopCategoriesTab />}
          {currentSection === "bestselling" && <BestSellingTab />}
          {currentSection === "offers" && (
            isInitialLoading ? (
              <div className="flex-1 flex items-center justify-center min-h-[250px]">
                <div className="w-7 h-7 rounded-full border-2 border-primary border-t-transparent animate-spin" />
              </div>
            ) : hasFeature("offers_promos") ? <PortalOffersTab /> : (
              <FeatureLockedScreen
                featureKey="offers_promos"
                title="Offers & Promo Codes on Guest Portal"
                description="Showcase live banner discounts, coupon codes, and special table promotions on your customer ordering portal."
                requiredTier="Pro Growth Plan"
              />
            )
          )}
          {currentSection === "waiter" && <RequestWaiterTab />}
          {currentSection === "social" && (
            isInitialLoading ? (
              <div className="flex-1 flex items-center justify-center min-h-[250px]">
                <div className="w-7 h-7 rounded-full border-2 border-primary border-t-transparent animate-spin" />
              </div>
            ) : (hasFeature("social_campaign") || hasFeature("wifi_sharing")) ? <SocialMediaTab /> : (
              <FeatureLockedScreen
                featureKey="social_campaign"
                title="Social Media & Guest Wi-Fi Sharing"
                description="Drive Instagram follows with instant dining discount incentives and share guest Wi-Fi credentials seamlessly."
                requiredTier="Pro Growth Plan"
              />
            )
          )}
          {currentSection === "games" && (
            isInitialLoading ? (
              <div className="flex-1 flex items-center justify-center min-h-[250px]">
                <div className="w-7 h-7 rounded-full border-2 border-primary border-t-transparent animate-spin" />
              </div>
            ) : hasFeature("table_games") ? <TableGamesTab /> : (
              <FeatureLockedScreen
                featureKey="table_games"
                title="Interactive Table Games Hub"
                description="Foodie Trivia Showdown, Table Dare & Spin Wheel, and Table Tic-Tac-Toe vs Chef Bot to entertain diners while they wait."
                requiredTier="Pro Growth Plan"
              />
            )
          )}
          {currentSection === "operations" && <OrderingOperationsTab />}
        </div>
      </div>
    </div>
  );
}
