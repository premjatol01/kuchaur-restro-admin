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
    await publishChanges();
  };

  return (
    <div className="space-y-5">
      {error && (
        <div className="p-3 rounded-xl bg-red-500/10 border border-red-500/20 text-red-600 dark:text-red-400 text-xs flex items-center justify-between gap-3">
          <span className="font-medium">{error}</span>
          <button
            type="button"
            onClick={() => fetchPortalData(true)}
            className="px-3 py-1 rounded-lg bg-red-600 hover:bg-red-700 text-white font-semibold shrink-0 cursor-pointer"
          >
            Retry
          </button>
        </div>
      )}
      {/* Single Row Top Bar: Portal Preview URL + Action Buttons (Preview Portal, Publish Changes) */}
      <div className="bg-surface rounded-xl border border-theme px-4 py-3 flex flex-col md:flex-row md:items-center justify-between gap-3 shadow-xs">
        {/* Left: Website / Portal URL */}
        <div className="flex items-center gap-2.5 min-w-0 flex-1">
          <div className="w-8 h-8 rounded-lg bg-primary/10 text-primary flex items-center justify-center shrink-0">
            <Globe size={16} />
          </div>
          <div className="flex items-center gap-2 min-w-0 bg-surface-soft border border-theme px-3 py-1.5 rounded-lg flex-1 max-w-xl">
            <span className="text-[11px] font-semibold text-secondary shrink-0">
              Portal Preview:
            </span>
            <span className="text-xs font-mono font-medium text-theme truncate">
              {previewPortalUrl}
            </span>
            <button
              type="button"
              onClick={handleCopyUrl}
              title="Copy Portal Preview URL"
              className="p-1 rounded text-secondary hover:text-primary hover:bg-surface transition-colors cursor-pointer shrink-0 ml-auto"
            >
              {copied ? (
                <Check size={14} className="text-green-600" />
              ) : (
                <Copy size={14} />
              )}
            </button>
          </div>
          <span className="hidden sm:inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-xs font-semibold bg-emerald-100 text-emerald-800 shrink-0">
            <span className="w-1.5 h-1.5 rounded-full bg-emerald-600 animate-pulse" />
            Portal Live
          </span>
        </div>

        {/* Right: Single Row Action Buttons (Preview Portal, Publish Changes) */}
        <div className="flex items-center gap-2 self-end md:self-auto shrink-0">
          <Button
            variant="outline"
            size="sm"
            icon={ExternalLink}
            onClick={handlePreviewPortal}
            title="Preview live customer menu portal with dummy table"
          >
            Preview Portal
          </Button>

          <Button
            variant="primary"
            size="sm"
            icon={isDirty ? UploadCloud : Check}
            loading={saving}
            disabled={saving}
            onClick={handlePublish}
          >
            {isDirty ? "Publish Changes" : "Changes Live"}
          </Button>
        </div>
      </div>

      {/* Main Section Tabs Layout (like RestaurantProfilePage) */}
      <div className="flex flex-col lg:flex-row gap-5">
        {/* Section Navigation Sidebar */}
        <aside className="lg:w-64 flex-shrink-0">
          <nav className="bg-surface rounded-xl border border-theme overflow-hidden shadow-xs">
            {TABS.map(({ id, label, icon: Icon, badge, featureKey }) => {
              const isLocked = featureKey && !hasFeature(featureKey);
              return (
                <button
                  key={id}
                  onClick={() => handleTabChange(id)}
                  className={`w-full flex items-center justify-between text-left px-4 py-3 text-sm transition-colors border-b border-theme last:border-0 cursor-pointer ${
                    currentSection === id
                      ? "bg-primary text-white font-medium"
                      : isLocked
                      ? "text-secondary hover:bg-primary-light/40"
                      : "text-theme hover:bg-primary-light"
                  }`}
                >
                  <div className="flex items-center gap-2.5 min-w-0">
                    <Icon size={16} className="flex-shrink-0" />
                    <span className="truncate">{label}</span>
                  </div>
                  {isLocked ? (
                    <span className="inline-flex items-center gap-1 text-[10px] font-bold px-1.5 py-0.5 rounded bg-amber-500/15 text-amber-700 dark:text-amber-400 border border-amber-500/30">
                      <Lock size={10} /> Pro
                    </span>
                  ) : badge ? (
                    <span
                      className={`text-[10px] font-bold px-1.5 py-0.5 rounded-full ${
                        currentSection === id
                          ? "bg-white/20 text-white"
                          : "bg-surface-soft text-secondary"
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
