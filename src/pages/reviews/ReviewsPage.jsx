import { useEffect, useState } from "react";
import { AlertTriangle, CheckCircle, Clock, Eye, Filter, MessageSquare, RotateCcw, XCircle, Star } from "lucide-react";
import { toast } from "sonner";
import { useReviewsStore } from "../../store/reviewsStore";
import Button from "../../components/ui/Button";
import EmptyState from "../../components/ui/EmptyState";
import ReviewFilterDrawer from "./components/ReviewFilterDrawer";
import ReviewList from "./components/ReviewList";
import Pagination from "../../components/ui/Pagination";
import ReviewActionModal from "./modals/ReviewActionModal";
import FeatureLockedScreen from "../../components/FeatureLockedScreen";
import { useSubscriptionPlan } from "../../hooks/useSubscriptionPlan";

const SUCCESS_MESSAGES = {
  accepted: "Review accepted. It's now visible to customers.",
  rejected: "Review rejected. It will stay hidden.",
};

function SummaryCards({ stats }) {
  const cards = [
    { label: "Total reviews", value: stats.total, Icon: MessageSquare },
    { label: "Pending", value: stats.pending, Icon: Clock },
    { label: "Accepted", value: stats.accepted, Icon: CheckCircle },
    { label: "Rejected", value: stats.rejected, Icon: XCircle },
    {
      label: "Portfolio Top 5",
      value: `${stats.portfolioSelected || 0}/5`,
      Icon: Star,
    },
  ];

  return (
    <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-5 bg-surface rounded-2xl border border-theme divide-y md:divide-y-0 md:divide-x divide-theme">
      {cards.map(({ label, value, Icon }) => (
        <div key={label} className="p-4 flex items-center justify-between gap-3">
          <div className="min-w-0">
            <p className="text-xs text-secondary truncate">{label}</p>
            <p className="text-xl font-medium font-mono-tabular text-theme mt-1 truncate">{value}</p>
          </div>
          <Icon size={16} strokeWidth={1.5} className="text-muted shrink-0" />
        </div>
      ))}
    </div>
  );
}

function SkeletonLoader() {
  return (
    <div className="space-y-4 flex-1 flex flex-col opacity-70" aria-busy="true" aria-label="Loading reviews">
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        {[1, 2, 3, 4].map((i) => <div key={i} className="h-[74px] bg-surface-raised border border-theme rounded-2xl" />)}
      </div>
      <div className="h-14 bg-surface-raised border border-theme rounded-2xl" />
      <div className="flex-1 bg-surface rounded-2xl border border-theme p-4 space-y-3">
        {[1, 2, 3, 4, 5].map((i) => <div key={i} className="h-12 bg-surface-raised rounded-xl" />)}
      </div>
    </div>
  );
}

function ErrorState({ message, onRetry }) {
  return (
    <div className="bg-surface rounded-2xl border border-theme p-8 flex flex-col items-center text-center gap-3" role="alert">
      <div className="w-10 h-10 rounded-full bg-red-500/10 flex items-center justify-center">
        <AlertTriangle size={18} strokeWidth={1.5} className="text-[#dc2626]" />
      </div>
      <div>
        <p className="font-medium text-theme">Couldn't load reviews</p>
        <p className="text-sm text-secondary mt-0.5">{message}</p>
      </div>
      <Button variant="secondary" onClick={onRetry}>
        <RotateCcw size={15} className="mr-2" /> Try again
      </Button>
    </div>
  );
}

export default function ReviewsPage() {
  const { hasFeature, isInitialLoading } = useSubscriptionPlan();

  if (isInitialLoading) {
    return (
      <div className="flex-1 flex items-center justify-center min-h-[300px]">
        <div className="w-8 h-8 rounded-full border-2 border-primary border-t-transparent animate-spin" />
      </div>
    );
  }

  if (!hasFeature("google_review")) {
    return (
      <FeatureLockedScreen
        featureKey="google_review"
        title="Google Review Booster & Ratings"
      />
    );
  }

  return <ReviewsContent />;
}

function ReviewsContent() {
  const {
    reviews, total, stats, filters, shownPage, pageSize, loading, loaded, error,
    fetchReviews, setFilters, clearFilters, setPage, moderateReview, togglePortfolio,
  } = useReviewsStore();

  const [confirm, setConfirm] = useState(null); // { review, action }
  const [submitting, setSubmitting] = useState(false);
  const [showFilters, setShowFilters] = useState(false);
  const [togglingPortfolioId, setTogglingPortfolioId] = useState(null);

  useEffect(() => { fetchReviews(); }, [fetchReviews]);

  const hasFilters = Object.values(filters).some(Boolean);
  const activeFiltersCount = [
    filters.status,
    filters.rating,
    filters.portfolioOnly,
    filters.datePreset || (filters.dateFrom || filters.dateTo),
  ].filter(Boolean).length;

  const handleConfirm = async () => {
    setSubmitting(true);
    const reviewId = confirm.review.id || confirm.review._id;
    const result = await moderateReview(reviewId, confirm.action);
    setSubmitting(false);
    if (result.success) {
      toast.success(SUCCESS_MESSAGES[confirm.action]);
      setConfirm(null);
    } else {
      toast.error(result.message);
    }
  };

  const handleTogglePortfolio = async (review) => {
    const reviewId = String(review.id || review._id);
    if (togglingPortfolioId) return;
    setTogglingPortfolioId(reviewId);
    try {
      const result = await togglePortfolio(review.id || review._id);
      if (result.success) {
        toast.success(result.message);
      } else {
        toast.error(result.message);
      }
    } finally {
      setTogglingPortfolioId(null);
    }
  };

  const renderContent = () => {
    if (error) return <ErrorState message={error} onRetry={() => fetchReviews(true)} />;

    if (stats.total === 0) {
      return (
        <div className="flex-1 flex items-center justify-center bg-surface border border-theme rounded-xl p-8">
          <EmptyState
            title="No reviews yet"
            description="Reviews that customers submit through your restaurant's ordering page will show up here."
          />
        </div>
      );
    }

    if (total === 0) {
      return (
        <div className="flex-1 flex items-center justify-center p-8 text-center text-secondary bg-surface border border-theme rounded-xl">
          <div>
            <p>No reviews match your filters.</p>
            <button type="button" onClick={clearFilters} className="text-primary hover:underline mt-2 text-sm cursor-pointer">
              Clear filters
            </button>
          </div>
        </div>
      );
    }

    return (
      <div className="flex-1 min-h-0 flex flex-col bg-surface border border-theme rounded-2xl overflow-hidden">
        <ReviewList
          reviews={reviews}
          togglingPortfolioId={togglingPortfolioId}
          onAccept={(review) => setConfirm({ review, action: "accepted" })}
          onReject={(review) => setConfirm({ review, action: "rejected" })}
          onTogglePortfolio={handleTogglePortfolio}
        />
        <Pagination page={shownPage} pageSize={pageSize} total={total} onPageChange={setPage} disabled={loading} itemName="reviews" />
      </div>
    );
  };

  return (
    <div className="flex flex-col min-h-[calc(100dvh-8.25rem)] lg:h-[calc(100dvh-8.25rem)]">
      {/* Top Header Row: Info Line & Filter Button */}
      <div className="flex-none mb-3 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div className="flex items-center justify-between gap-3 text-[13px] text-secondary flex-1 min-w-0">
          <div className="flex items-start sm:items-center gap-2 min-w-0">
            <Eye size={15} strokeWidth={1.5} className="flex-shrink-0 text-primary mt-0.5 sm:mt-0" />
            <p className="leading-relaxed">
              Accepted reviews appear on your website. Pick your top 5 reviews below to feature on your portfolio page.
            </p>
          </div>
          <span className="hidden md:inline-flex items-center gap-1.5 px-2.5 py-1 rounded-md bg-surface text-theme border border-theme text-xs font-medium font-mono-tabular shrink-0">
            <Star size={12} className="text-[#c27803]" />
            <span>{stats.portfolioSelected || 0}/5 portfolio</span>
          </span>
        </div>
        <Button
          variant="secondary"
          onClick={() => setShowFilters(true)}
          className="shrink-0 flex items-center gap-2 cursor-pointer self-start sm:self-auto"
        >
          <Filter size={15} strokeWidth={1.5} /> Filters
          {activeFiltersCount > 0 && (
            <span className="w-5 h-5 rounded-full bg-primary text-white text-xs flex items-center justify-center font-medium font-mono-tabular">
              {activeFiltersCount}
            </span>
          )}
        </Button>
      </div>

      {!loaded && !error ? (
        <SkeletonLoader />
      ) : (
        <div className="flex-1 min-h-0 flex flex-col">
          {loaded && <div className="flex-none mb-3"><SummaryCards stats={stats} /></div>}
          {hasFilters && (
            <div className="flex-none mb-3 flex items-center justify-between px-1">
              <span className="text-xs text-secondary">
                Filtered: {total} {total === 1 ? "review" : "reviews"} found
              </span>
              <button
                type="button"
                onClick={clearFilters}
                className="text-xs text-primary hover:underline cursor-pointer font-medium"
              >
                Clear filters
              </button>
            </div>
          )}
          <div className={`flex-1 min-h-0 flex flex-col ${loading ? "opacity-60 pointer-events-none transition-opacity" : "transition-opacity"}`} aria-busy={loading}>
            {renderContent()}
          </div>
        </div>
      )}

      {/* Filter Sidebar Drawer */}
      <ReviewFilterDrawer
        isOpen={showFilters}
        onClose={() => setShowFilters(false)}
        filters={filters}
        onApply={(newFilters) => setFilters(newFilters)}
        onReset={clearFilters}
      />

      {confirm && (
        <ReviewActionModal
          review={confirm.review}
          action={confirm.action}
          loading={submitting}
          onConfirm={handleConfirm}
          onCancel={() => setConfirm(null)}
        />
      )}
    </div>
  );
}
