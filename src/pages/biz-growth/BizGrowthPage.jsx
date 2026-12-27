import { getBackendOrigin } from "../../utils/network";
import { useState, useEffect, useMemo } from "react";
import {
  Search,
  Video,
  FileText,
  Newspaper,
  Share2,
  ExternalLink,
  Play,
  Clock,
  Sparkles,
  BookOpen,
  ArrowRight,
  Flame,
  CheckCircle2,
  Bookmark
} from "lucide-react";
import { bizGrowthApi } from "../../api/bizGrowth.api";
import { clear404Cache } from "../../api/client";
import SearchInput from "../../components/ui/SearchInput";
import EmptyState from "../../components/ui/EmptyState";
import VideoPlayerModal from "./modals/VideoPlayerModal";
import FeatureLockedScreen from "../../components/FeatureLockedScreen";
import { useSubscriptionPlan } from "../../hooks/useSubscriptionPlan";

const TABS = [
  { id: "all", label: "All resources", icon: null },
  { id: "youtube", label: "Video masterclasses", icon: Video, color: "text-primary", badgeBg: "bg-surface text-theme border-theme" },
  { id: "blog", label: "Articles & guides", icon: FileText, color: "text-secondary", badgeBg: "bg-surface text-theme border-theme" },
  { id: "news", label: "Industry news", icon: Newspaper, color: "text-secondary", badgeBg: "bg-surface text-theme border-theme" },
  { id: "social", label: "Social media & marketing", icon: Share2, color: "text-secondary", badgeBg: "bg-surface text-theme border-theme" },
];

export default function BizGrowthPage() {
  const { hasFeature, isInitialLoading } = useSubscriptionPlan();

  if (isInitialLoading) {
    return (
      <div className="flex-1 flex items-center justify-center min-h-[300px]">
        <div className="w-8 h-8 rounded-full border-2 border-primary border-t-transparent animate-spin" />
      </div>
    );
  }

  if (!hasFeature("biz_growth")) {
    return (
      <FeatureLockedScreen
        featureKey="biz_growth"
        title="Biz Growth Hub & Masterclasses"
        requiredTier="Pro Growth Plan"
      />
    );
  }

  const [items, setItems] = useState([]);
  const [categories, setCategories] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [activeTab, setActiveTab] = useState("all");
  const [selectedCategory, setSelectedCategory] = useState("all");
  const [search, setSearch] = useState("");
  const [selectedVideo, setSelectedVideo] = useState(null);

  const fetchResources = async (retry = false, isMountedCheck = () => true) => {
    if (!retry && error) return;
    if (retry) {
      clear404Cache("/biz-growth");
    }
    setLoading(true);
    if (retry) setError(null);
    try {
      const res = await bizGrowthApi.getAll({
        type: activeTab !== "all" ? activeTab : undefined,
        category: selectedCategory !== "all" ? selectedCategory : undefined,
        search: search.trim() || undefined,
      });
      const isSuccess = res?.data?.success ?? res?.success;
      const dataPayload = res?.data?.data || res?.data || {};
      if (isMountedCheck() && (isSuccess || dataPayload?.items)) {
        setItems(dataPayload.items || []);
        if (dataPayload.categories) {
          setCategories(dataPayload.categories);
        }
        setError(null);
      }
    } catch (err) {
      console.warn("Could not load Biz Growth resources:", err);
      if (isMountedCheck()) {
        setError(err?.response?.data?.message || err?.message || "Failed to load Biz Growth resources.");
      }
    } finally {
      if (isMountedCheck()) setLoading(false);
    }
  };

  useEffect(() => {
    let isMounted = true;
    fetchResources(false, () => isMounted);
    return () => {
      isMounted = false;
    };
  }, [activeTab, selectedCategory, search]);

  const featuredItem = useMemo(() => {
    return items.find((i) => i.featured) || (items.length > 0 ? items[0] : null);
  }, [items]);

  const handleCardClick = (item) => {
    if (item.type === "youtube") {
      setSelectedVideo(item);
    } else if (item.url) {
      window.open(item.url, "_blank", "noopener,noreferrer");
    }
    // Track view in backend
    const id = item._id || item.id;
    if (id) {
      bizGrowthApi.getById(id).catch(() => { });
    }
  };

  return (
    <div className="space-y-6">
      {/* Featured Resource Spotlight (If available) */}
      {featuredItem && (
        <div className="bg-surface rounded-2xl border border-theme overflow-hidden transition-colors hover:border-theme-strong">
          <div className="flex flex-col lg:flex-row items-stretch lg:h-[260px]">
            {/* Thumbnail */}
            <div
              className="lg:w-2/5 aspect-video lg:aspect-auto h-48 lg:h-full bg-surface-raised relative overflow-hidden group cursor-pointer shrink-0"
              onClick={() => handleCardClick(featuredItem)}
            >
              <img
                src={
                  featuredItem.thumbnail
                    ? featuredItem.thumbnail.startsWith("http")
                      ? featuredItem.thumbnail
                      : `${getBackendOrigin()}${featuredItem.thumbnail}`
                    : "https://images.unsplash.com/photo-1555396273-367ea4eb4db5?w=800&auto=format&fit=crop&q=80"
                }
                alt={featuredItem.title}
                className="w-full h-full object-cover"
              />
              <div className="absolute inset-0 bg-gradient-to-t from-black/50 via-transparent to-transparent flex items-end p-4">
                {featuredItem.type === "youtube" ? (
                  <div className="w-11 h-11 rounded-full bg-primary text-white flex items-center justify-center">
                    <Play size={18} className="fill-current ml-0.5" />
                  </div>
                ) : (
                  <div className="w-10 h-10 rounded-xl bg-surface/95 text-primary flex items-center justify-center border border-theme">
                    <BookOpen size={18} strokeWidth={1.5} />
                  </div>
                )}
              </div>
            </div>

            {/* Featured Content */}
            <div className="lg:w-3/5 p-5 sm:p-6 flex flex-col justify-between space-y-3 h-full overflow-hidden">
              <div className="space-y-2 min-w-0">
                <div className="flex items-center gap-2 flex-wrap">
                  <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-md text-xs font-medium bg-surface-raised text-primary border border-theme shrink-0">
                    <Sparkles size={11} />
                    Featured pick
                  </span>
                  <span className="text-xs text-secondary font-medium truncate">
                    &bull; {featuredItem.category || "Strategy"}
                  </span>
                  {featuredItem.readTime && (
                    <span className="text-xs text-secondary flex items-center gap-1 font-medium font-mono-tabular shrink-0">
                      <Clock size={12} />
                      {featuredItem.readTime}
                    </span>
                  )}
                </div>

                <h2
                  onClick={() => handleCardClick(featuredItem)}
                  className="text-lg sm:text-xl font-semibold text-theme hover:text-primary transition-colors cursor-pointer line-clamp-2 leading-snug"
                >
                  {featuredItem.title}
                </h2>

                <p className="text-xs sm:text-sm text-secondary leading-relaxed line-clamp-2">
                  {featuredItem.description}
                </p>
              </div>

              <div className="pt-2 flex items-center justify-between border-t border-theme shrink-0">
                <span className="text-xs text-secondary font-medium truncate max-w-[200px]">
                  By {featuredItem.sourceName || "KuchAur Growth Team"}
                </span>

                <button
                  type="button"
                  onClick={() => handleCardClick(featuredItem)}
                  className="inline-flex items-center gap-2 h-9 px-4 rounded-xl bg-primary hover:bg-primary-hover text-white font-medium text-xs sm:text-sm transition-colors cursor-pointer shrink-0"
                >
                  <span>{featuredItem.type === "youtube" ? "Watch masterclass" : "Read guide"}</span>
                  <ArrowRight size={14} />
                </button>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Tabs & Search Controls */}
      <div className="space-y-4">
        {/* Navigation Tabs */}
        <div className="inline-flex items-center gap-1 p-1 rounded-xl bg-surface-raised border border-theme overflow-x-auto max-w-full scrollbar-none">
          {TABS.map((tab) => {
            const Icon = tab.icon;
            const active = activeTab === tab.id;
            return (
              <button
                key={tab.id}
                onClick={() => setActiveTab(tab.id)}
                className={`inline-flex items-center gap-2 px-3.5 py-1.5 rounded-lg text-[13px] font-medium transition-colors cursor-pointer whitespace-nowrap shrink-0 ${active
                  ? "bg-surface text-theme border border-theme"
                  : "text-secondary hover:text-theme"
                  }`}
              >
                {Icon && <Icon size={15} strokeWidth={1.5} className={active ? "text-primary" : "text-muted"} />}
                <span>{tab.label}</span>
              </button>
            );
          })}
        </div>

        {/* Search & Category Filter */}
        <div className="flex flex-col sm:flex-row gap-3 items-center justify-between">
          <div className="w-full sm:max-w-md">
            <SearchInput
              value={search}
              onChange={setSearch}
              placeholder="Search by topic, keyword, or title..."
            />
          </div>

          {/* Categories Pill Selector */}
          <div className="flex items-center gap-1.5 overflow-x-auto w-full sm:w-auto pb-1 scrollbar-none">
            <button
              type="button"
              onClick={() => setSelectedCategory("all")}
              className={`px-3 py-1.5 rounded-lg text-xs font-medium transition-colors cursor-pointer whitespace-nowrap border ${selectedCategory === "all"
                ? "bg-surface text-theme border-theme-strong"
                : "text-secondary hover:text-theme bg-surface-raised border-theme"
                }`}
            >
              All topics
            </button>
            {categories.map((cat) => (
              <button
                key={cat}
                type="button"
                onClick={() => setSelectedCategory(cat)}
                className={`px-3 py-1.5 rounded-lg text-xs font-medium transition-colors cursor-pointer whitespace-nowrap border ${selectedCategory === cat
                  ? "bg-surface text-theme border-theme-strong"
                  : "text-secondary hover:text-theme bg-surface-raised border-theme"
                  }`}
              >
                {cat}
              </button>
            ))}
          </div>
        </div>
      </div>

      {/* Resources Grid */}
      {loading ? (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5">
          {[1, 2, 3, 4, 5, 6].map((i) => (
            <div key={i} className="bg-surface rounded-2xl border border-theme p-4 space-y-3 opacity-70">
              <div className="aspect-video bg-surface-raised rounded-xl" />
              <div className="h-4 bg-surface-raised rounded-lg w-3/4" />
              <div className="h-3 bg-surface-raised rounded-lg w-full" />
              <div className="h-3 bg-surface-raised rounded-lg w-2/3" />
            </div>
          ))}
        </div>
      ) : error ? (
        <div className="p-5 rounded-2xl bg-surface border border-theme text-[#dc2626] text-sm flex items-center justify-between gap-4">
          <span className="font-medium">{error}</span>
          <button
            type="button"
            onClick={() => fetchResources(true)}
            className="px-3.5 py-1.5 rounded-lg bg-[#dc2626] hover:bg-[#b91c1c] text-white text-xs font-medium shrink-0 cursor-pointer transition-colors"
          >
            Retry
          </button>
        </div>
      ) : items.length === 0 ? (
        <div className="bg-surface rounded-2xl border border-theme p-12 text-center">
          <EmptyState
            title="No growth resources found"
            description="Try selecting another category or clear your search query."
          />
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5">
          {items.map((item) => {
            const id = item._id || item.id;
            const tabConf = TABS.find((t) => t.id === item.type) || TABS[1];
            const TypeIcon = tabConf.icon || BookOpen;
            const thumb = item.thumbnail
              ? item.thumbnail.startsWith("http")
                ? item.thumbnail
                : `${getBackendOrigin()}${item.thumbnail}`
              : null;

            return (
              <div
                key={id}
                className="bg-surface rounded-2xl border border-theme overflow-hidden hover:border-theme-strong transition-colors flex flex-col justify-between group"
              >
                <div>
                  {/* Thumbnail / Header */}
                  <div
                    onClick={() => handleCardClick(item)}
                    className="relative aspect-video bg-surface-raised overflow-hidden cursor-pointer"
                  >
                    {thumb ? (
                      <img
                        src={thumb}
                        alt={item.title}
                        className="w-full h-full object-cover"
                      />
                    ) : (
                      <div className="w-full h-full flex items-center justify-center bg-surface-raised text-muted">
                        <TypeIcon size={32} strokeWidth={1.5} />
                      </div>
                    )}

                    {/* Play Overlay for YouTube */}
                    {item.type === "youtube" && (
                      <div className="absolute inset-0 bg-black/25 group-hover:bg-black/15 flex items-center justify-center transition-colors">
                        <div className="w-11 h-11 rounded-full bg-primary text-white flex items-center justify-center">
                          <Play size={18} className="fill-current ml-0.5" />
                        </div>
                      </div>
                    )}

                    {/* Type Badge */}
                    <div className="absolute top-3 left-3">
                      <span className={`inline-flex items-center gap-1 px-2.5 py-0.5 rounded-md text-[11px] font-medium border ${tabConf.badgeBg}`}>
                        <TypeIcon size={11} strokeWidth={1.5} />
                        <span>{tabConf.label.split(" ")[0]}</span>
                      </span>
                    </div>

                    {/* Read / Watch Time */}
                    {item.readTime && (
                      <div className="absolute bottom-3 right-3">
                        <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-md text-[11px] font-medium font-mono-tabular bg-black/75 text-white">
                          <Clock size={10} />
                          <span>{item.readTime}</span>
                        </span>
                      </div>
                    )}
                  </div>

                  {/* Body Content */}
                  <div className="p-5 space-y-2">
                    <div className="flex items-center justify-between text-xs text-secondary">
                      <span className="font-medium text-primary">
                        {item.category || "Growth"}
                      </span>
                      <span>{item.sourceName || "KuchAur Insights"}</span>
                    </div>

                    <h3
                      onClick={() => handleCardClick(item)}
                      className="font-semibold text-[15px] text-theme line-clamp-2 hover:text-primary transition-colors cursor-pointer leading-snug"
                    >
                      {item.title}
                    </h3>

                    {item.description && (
                      <p className="text-xs text-secondary line-clamp-2 leading-relaxed">
                        {item.description}
                      </p>
                    )}
                  </div>
                </div>

                {/* Card Footer */}
                <div className="px-5 pb-4 pt-3 border-t border-theme flex items-center justify-between">
                  <span className="text-xs text-secondary">
                    {item.type === "youtube" ? "Video guide" : item.type === "social" ? "Social playbook" : "Reading guide"}
                  </span>

                  <button
                    type="button"
                    onClick={() => handleCardClick(item)}
                    className="inline-flex items-center gap-1.5 text-xs font-medium text-primary hover:text-primary-hover transition-colors cursor-pointer"
                  >
                    <span>
                      {item.type === "youtube"
                        ? "Watch video"
                        : item.type === "social"
                          ? "View link"
                          : "Read article"}
                    </span>
                    {item.type === "youtube" ? <Play size={12} className="fill-current" /> : <ExternalLink size={12} />}
                  </button>
                </div>
              </div>
            );
          })}
        </div>
      )}

      {/* In-App Video Player Modal */}
      <VideoPlayerModal
        isOpen={Boolean(selectedVideo)}
        onClose={() => setSelectedVideo(null)}
        resource={selectedVideo}
      />
    </div>
  );
}
