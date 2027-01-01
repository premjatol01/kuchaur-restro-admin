import { formatCurrency } from "../orders/utils/orderUtils";
import { useEffect, useState, useMemo } from "react";
import { Link } from "react-router-dom";
import {
  Star,
  ArrowUpRight,
  ArrowDownRight,
  ChevronRight,
  AlertCircle,
  LoaderCircle,
} from "lucide-react";
import {
  ResponsiveContainer,
  AreaChart,
  Area,
  BarChart,
  Bar,
  PieChart,
  Pie,
  Cell,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
} from "recharts";
import { formatDistanceToNow } from "date-fns";
import { clear404Cache } from "../../api/client";
import { getRestaurantAnalytics } from "../../api/analytics.api";
import Button from "../../components/ui/Button";

function CustomChartTooltip({ active, payload, label, prefix = "", suffix = "" }) {
  if (active && payload && payload.length) {
    return (
      <div className="bg-surface border border-theme px-3 py-2.5 rounded-xl shadow-[0_8px_24px_rgba(0,0,0,0.08)] text-xs space-y-1">
        <p className="font-medium text-theme">{label}</p>
        {payload.map((entry, index) => (
          <div key={`item-${index}`} className="flex items-center gap-2">
            <span
              className="w-2 h-2 rounded-full shrink-0"
              style={{ backgroundColor: entry.color || entry.fill }}
            />
            <span className="text-secondary">{entry.name}:</span>
            <span className="font-medium font-mono-tabular text-theme ml-auto">
              {prefix}
              {typeof entry.value === "number" ? entry.value.toLocaleString() : entry.value}
              {suffix}
            </span>
          </div>
        ))}
      </div>
    );
  }
  return null;
}

export default function DashboardPage() {
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [salesTimeframe, setSalesTimeframe] = useState("7d"); // '7d' | '30d'

  const fetchAnalytics = async (retry = false) => {
    if (retry) {
      clear404Cache("/restaurant/analytics");
    }
    setLoading(true);
    setError(null);

    try {
      const res = await getRestaurantAnalytics();
      if (res.data?.success) {
        setData(res.data.data);
      } else {
        setError(res.data?.message || "Failed to load dashboard data");
      }
    } catch (err) {
      console.error("Dashboard analytics error:", err);
      setError(err?.response?.data?.message || err?.message || "Failed to connect to analytics service");
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchAnalytics();
  }, []);

  const kpi = data?.kpi || {
    todayRevenue: 0,
    todayOrders: 0,
    todayAvgOrderValue: 0,
    yesterdayRevenue: 0,
    yesterdayOrders: 0,
    activeTables: 0,
    totalTables: 0,
    occupancyRate: 0,
    allTimeRevenue: 0,
    allTimeOrders: 0,
    totalDiners: 0,
    averageRating: 5.0,
    pendingKOT: 0,
    totalDishes: 0,
    availableDishes: 0,
    totalReviews: 0,
    totalInquiries: 0,
    totalOffers: 0,
    totalSeatCapacity: 0,
    occupiedSeatCapacity: 0,
  };

  // Active sales data based on timeframe toggle
  const currentSalesData = useMemo(() => {
    return salesTimeframe === "30d" ? data?.salesTrends30 || [] : data?.salesTrends || [];
  }, [salesTimeframe, data]);

  const hourlyFlow = data?.hourlyFlow || [];
  const orderSourceBreakdown = data?.orderSourceBreakdown || [];
  const orderStatusBreakdown = data?.orderStatusBreakdown || [];
  const tableStatusBreakdown = data?.tableStatusBreakdown || [];
  const sectionDistribution = data?.sectionDistribution || [];
  const categoryDistribution = data?.categoryDistribution || [];
  const foodTypeDistribution = data?.foodTypeDistribution || [];
  const topDishes = data?.topDishes || [];
  const paymentModesBreakdown = data?.paymentModesBreakdown || [];
  const ratingDistribution = data?.ratingDistribution || [];
  const inquiryStatusBreakdown = data?.inquiryStatusBreakdown || [];
  const offersSummary = data?.offersSummary || { totalOffers: 0, activeOffers: 0, totalTimesAvailed: 0, totalDiscountGiven: 0 };
  const activeSessions = data?.activeSessions || [];
  const recentOrders = data?.recentOrders || [];
  const recentReviews = data?.recentReviews || [];

  const totalMenuItems = useMemo(() => {
    return categoryDistribution.reduce((acc, curr) => acc + (curr.count || 0), 0);
  }, [categoryDistribution]);

  // Revenue change vs yesterday calculation
  const revenueGrowthPct = useMemo(() => {
    if (!kpi.yesterdayRevenue) return kpi.todayRevenue > 0 ? 100 : 0;
    return Math.round(((kpi.todayRevenue - kpi.yesterdayRevenue) / kpi.yesterdayRevenue) * 100);
  }, [kpi.todayRevenue, kpi.yesterdayRevenue]);

  if (loading && !data) {
    return (
      <div className="flex flex-col items-center justify-center min-h-[60vh] gap-3">
        <LoaderCircle size={20} strokeWidth={1.5} className="text-primary animate-spin" />
        <p className="text-sm font-medium text-theme">Loading operations overview</p>
        <p className="text-xs text-muted">Aggregating live orders, tables, menu, reviews and inquiries</p>
      </div>
    );
  }

  return (
    <div className="space-y-8 pb-8">
      {error && (
        <div className="p-4 rounded-xl bg-red-500/10 border border-red-500/20 text-red-700 dark:text-red-400 text-xs flex items-center justify-between gap-4">
          <span className="flex items-center gap-2">
            <AlertCircle size={16} strokeWidth={1.5} /> {error}
          </span>
          <Button
            size="sm"
            variant="secondary"
            loading={loading}
            onClick={() => fetchAnalytics(true)}
          >
            Retry
          </Button>
        </div>
      )}

      {/* ─── 1. TOP KPI SUMMARY CARDS ─────────────────────────────────── */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        {/* KPI 1: Today's Revenue */}
        <div className="bg-surface rounded-2xl border border-theme p-5 shadow-[0_1px_2px_rgba(0,0,0,0.04)] flex flex-col justify-between gap-4">
          <span className="text-xs font-medium text-secondary">
            Today&apos;s revenue
          </span>
          <div className="flex items-baseline gap-2.5">
            <p className="text-2xl sm:text-[28px] font-medium font-mono-tabular tracking-[-0.02em] leading-none text-theme">
              {formatCurrency(kpi.todayRevenue)}
            </p>
            {revenueGrowthPct !== 0 && (
              <span
                className={`text-xs font-medium font-mono-tabular inline-flex items-center gap-0.5 ${
                  revenueGrowthPct >= 0 ? "text-[#16a34a]" : "text-[#dc2626]"
                }`}
              >
                {revenueGrowthPct >= 0 ? <ArrowUpRight size={13} strokeWidth={1.5} /> : <ArrowDownRight size={13} strokeWidth={1.5} />}
                {revenueGrowthPct > 0 ? `+${revenueGrowthPct}%` : `${revenueGrowthPct}%`}
              </span>
            )}
          </div>
          <div className="flex items-center justify-between pt-3 border-t border-theme-faded text-xs">
            <span className="text-muted">Average per bill</span>
            <span className="font-medium font-mono-tabular text-theme">{formatCurrency(kpi.todayAvgOrderValue)}</span>
          </div>
        </div>

        {/* KPI 2: Today's Orders */}
        <div className="bg-surface rounded-2xl border border-theme p-5 shadow-[0_1px_2px_rgba(0,0,0,0.04)] flex flex-col justify-between gap-4">
          <div className="flex items-center justify-between gap-2">
            <span className="text-xs font-medium text-secondary">
              Orders today
            </span>
            {kpi.pendingKOT > 0 && (
              <span className="inline-flex items-center gap-1.5 text-xs font-medium font-mono-tabular text-amber-700 dark:text-amber-400">
                <span className="w-1.5 h-1.5 rounded-full bg-amber-500" />
                {kpi.pendingKOT} in kitchen
              </span>
            )}
          </div>
          <p className="text-2xl sm:text-[28px] font-medium font-mono-tabular tracking-[-0.02em] leading-none text-theme">
            {kpi.todayOrders.toLocaleString()}
          </p>
          <div className="flex items-center justify-between pt-3 border-t border-theme-faded text-xs">
            <span className="text-muted">All-time volume</span>
            <span className="font-medium font-mono-tabular text-theme">{kpi.allTimeOrders.toLocaleString()} orders</span>
          </div>
        </div>

        {/* KPI 3: Floor Occupancy */}
        <div className="bg-surface rounded-2xl border border-theme p-5 shadow-[0_1px_2px_rgba(0,0,0,0.04)] flex flex-col justify-between gap-4">
          <div className="flex items-center justify-between gap-2">
            <span className="text-xs font-medium text-secondary">
              Floor occupancy
            </span>
            <span className="text-xs font-medium font-mono-tabular text-secondary">
              {kpi.activeTables} of {kpi.totalTables} tables
            </span>
          </div>
          <p className="text-2xl sm:text-[28px] font-medium font-mono-tabular tracking-[-0.02em] leading-none text-theme">
            {kpi.occupancyRate}%
          </p>
          <div className="flex items-center justify-between pt-3 border-t border-theme-faded text-xs">
            <span className="text-muted">Seated capacity</span>
            <span className="font-medium font-mono-tabular text-theme">
              {kpi.occupiedSeatCapacity} / {kpi.totalSeatCapacity} seats
            </span>
          </div>
        </div>

        {/* KPI 4: Diner Rating & Reach */}
        <div className="bg-surface rounded-2xl border border-theme p-5 shadow-[0_1px_2px_rgba(0,0,0,0.04)] flex flex-col justify-between gap-4">
          <span className="text-xs font-medium text-secondary">
            Diner rating
          </span>
          <div className="flex items-center gap-2">
            <p className="text-2xl sm:text-[28px] font-medium font-mono-tabular tracking-[-0.02em] leading-none text-theme flex items-center gap-1.5">
              <span>{kpi.averageRating}</span>
              <Star size={18} strokeWidth={1.5} className="text-amber-500 fill-amber-500" />
            </p>
            <span className="text-xs text-muted font-mono-tabular">({kpi.totalReviews} reviews)</span>
          </div>
          <div className="flex items-center justify-between pt-3 border-t border-theme-faded text-xs">
            <span className="text-muted">Diners served</span>
            <span className="font-medium font-mono-tabular text-theme">{kpi.totalDiners.toLocaleString()}</span>
          </div>
        </div>
      </div>

      {/* ─── MODULE 1: ORDERS & REVENUE GRAPHS ──────────────────────────── */}
      <div className="space-y-4">
        <div className="flex items-center justify-between">
          <h2 className="text-base font-medium text-theme">
            Orders and sales velocity
          </h2>
          <Link to="/orders" className="text-xs font-medium text-primary hover:underline inline-flex items-center gap-0.5">
            <span>View orders</span>
            <ChevronRight size={14} strokeWidth={1.5} />
          </Link>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
          {/* Chart: Sales Revenue Curve with Timeframe Toggle */}
          <div className="lg:col-span-2 bg-surface rounded-2xl border border-theme p-5 shadow-[0_1px_2px_rgba(0,0,0,0.04)] flex flex-col justify-between">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 mb-5">
              <div>
                <h3 className="font-medium text-sm text-theme">
                  Revenue trend
                </h3>
                <p className="text-xs text-muted mt-0.5">
                  Daily turnover from live and completed orders
                </p>
              </div>

              <div className="flex items-center gap-1 bg-surface-raised p-1 rounded-lg border border-theme self-start sm:self-auto">
                <button
                  type="button"
                  onClick={() => setSalesTimeframe("7d")}
                  className={`px-3 py-1 text-xs font-medium rounded-md transition-colors duration-150 cursor-pointer ${
                    salesTimeframe === "7d" ? "bg-surface text-theme shadow-xs" : "text-secondary hover:text-theme"
                  }`}
                >
                  7 days
                </button>
                <button
                  type="button"
                  onClick={() => setSalesTimeframe("30d")}
                  className={`px-3 py-1 text-xs font-medium rounded-md transition-colors duration-150 cursor-pointer ${
                    salesTimeframe === "30d" ? "bg-surface text-theme shadow-xs" : "text-secondary hover:text-theme"
                  }`}
                >
                  30 days
                </button>
              </div>
            </div>

            <div className="h-[280px] w-full pt-1">
              <ResponsiveContainer width="100%" height="100%">
                <AreaChart data={currentSalesData} margin={{ top: 10, right: 10, left: -10, bottom: 0 }}>
                  <defs>
                    <linearGradient id="revenueVelocityGradient" x1="0" y1="0" x2="0" y2="1">
                      <stop offset="5%" stopColor="#d9480f" stopOpacity={0.22} />
                      <stop offset="95%" stopColor="#d9480f" stopOpacity={0.0} />
                    </linearGradient>
                  </defs>
                  <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="var(--color-border)" />
                  <XAxis
                    dataKey="date"
                    axisLine={false}
                    tickLine={false}
                    tick={{ fontSize: 11, fill: "var(--color-text-muted)" }}
                  />
                  <YAxis
                    axisLine={false}
                    tickLine={false}
                    tickFormatter={(val) => `₹${val >= 1000 ? `${(val / 1000).toFixed(0)}k` : val}`}
                    tick={{ fontSize: 11, fill: "var(--color-text-muted)" }}
                  />
                  <Tooltip content={<CustomChartTooltip prefix="₹" />} />
                  <Area
                    type="monotone"
                    dataKey="revenue"
                    name="Revenue"
                    stroke="#d9480f"
                    strokeWidth={2}
                    fillOpacity={1}
                    fill="url(#revenueVelocityGradient)"
                  />
                </AreaChart>
              </ResponsiveContainer>
            </div>
          </div>

          {/* Chart: Order Source Breakdown */}
          <div className="bg-surface rounded-2xl border border-theme p-5 shadow-[0_1px_2px_rgba(0,0,0,0.04)] flex flex-col justify-between">
            <div>
              <h3 className="font-medium text-sm text-theme">
                Order channels
              </h3>
              <p className="text-xs text-muted mt-0.5">
                QR self-ordering vs staff entry
              </p>
            </div>

            <div className="h-[212px] w-full relative my-auto">
              <ResponsiveContainer width="100%" height="100%">
                <PieChart>
                  <Pie
                    data={orderSourceBreakdown}
                    cx="50%"
                    cy="50%"
                    innerRadius={56}
                    outerRadius={80}
                    paddingAngle={3}
                    dataKey="count"
                  >
                    {orderSourceBreakdown.map((entry, index) => (
                      <Cell key={`source-cell-${index}`} fill={entry.color} />
                    ))}
                  </Pie>
                  <Tooltip content={<CustomChartTooltip suffix=" orders" />} />
                </PieChart>
              </ResponsiveContainer>
              <div className="absolute inset-0 flex flex-col items-center justify-center pointer-events-none">
                <span className="text-2xl font-medium font-mono-tabular text-theme">{kpi.allTimeOrders}</span>
                <span className="text-xs text-muted">Orders</span>
              </div>
            </div>

            <div className="grid grid-cols-2 gap-2 pt-3 border-t border-theme-faded text-xs">
              {orderSourceBreakdown.map((item) => (
                <div key={item.name} className="flex items-center gap-2 min-w-0">
                  <span className="w-2 h-2 rounded-full shrink-0" style={{ backgroundColor: item.color }} />
                  <span className="text-secondary truncate">{item.name}</span>
                  <span className="font-medium font-mono-tabular text-theme ml-auto">{item.count}</span>
                </div>
              ))}
            </div>
          </div>
        </div>

        {/* Secondary Orders Row: Rush Hours & Order Status Breakdown */}
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
          {/* Chart: Hourly Rush Flow */}
          <div className="bg-surface rounded-2xl border border-theme p-5 shadow-[0_1px_2px_rgba(0,0,0,0.04)]">
            <div className="mb-4">
              <h3 className="font-medium text-sm text-theme">
                Hourly dining flow
              </h3>
              <p className="text-xs text-muted mt-0.5">
                Orders placed by hour of day
              </p>
            </div>

            <div className="h-[240px] w-full">
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={hourlyFlow} margin={{ top: 10, right: 10, left: -20, bottom: 0 }}>
                  <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="var(--color-border)" />
                  <XAxis
                    dataKey="hour"
                    axisLine={false}
                    tickLine={false}
                    tick={{ fontSize: 10, fill: "var(--color-text-muted)" }}
                  />
                  <YAxis
                    axisLine={false}
                    tickLine={false}
                    tick={{ fontSize: 10, fill: "var(--color-text-muted)" }}
                  />
                  <Tooltip content={<CustomChartTooltip suffix=" orders" />} />
                  <Bar dataKey="orders" name="Orders" fill="#d9480f" radius={[4, 4, 0, 0]} maxBarSize={20} />
                </BarChart>
              </ResponsiveContainer>
            </div>
          </div>

          {/* Chart: Order Status Breakdown */}
          <div className="bg-surface rounded-2xl border border-theme p-5 shadow-[0_1px_2px_rgba(0,0,0,0.04)]">
            <div className="mb-4">
              <h3 className="font-medium text-sm text-theme">
                Kitchen ticket status
              </h3>
              <p className="text-xs text-muted mt-0.5">
                Active vs fulfilled kitchen orders
              </p>
            </div>

            <div className="h-[240px] w-full">
              <ResponsiveContainer width="100%" height="100%">
                <BarChart
                  data={orderStatusBreakdown}
                  layout="vertical"
                  margin={{ top: 10, right: 20, left: 20, bottom: 0 }}
                >
                  <CartesianGrid strokeDasharray="3 3" horizontal={false} stroke="var(--color-border)" />
                  <XAxis type="number" axisLine={false} tickLine={false} tick={{ fontSize: 10, fill: "var(--color-text-muted)" }} />
                  <YAxis
                    dataKey="name"
                    type="category"
                    axisLine={false}
                    tickLine={false}
                    tick={{ fontSize: 11, fill: "var(--color-text-secondary)" }}
                    width={80}
                  />
                  <Tooltip content={<CustomChartTooltip suffix=" orders" />} />
                  <Bar dataKey="count" name="Orders" radius={[0, 4, 4, 0]} maxBarSize={18}>
                    {orderStatusBreakdown.map((entry, index) => (
                      <Cell key={`status-bar-${index}`} fill={entry.color} />
                    ))}
                  </Bar>
                </BarChart>
              </ResponsiveContainer>
            </div>
          </div>
        </div>
      </div>

      {/* ─── MODULE 2: FLOOR & TABLES GRAPHS ───────────────────────────── */}
      <div className="space-y-4">
        <div className="flex items-center justify-between">
          <h2 className="text-base font-medium text-theme">
            Floor and table operations
          </h2>
          <Link to="/floor-map" className="text-xs font-medium text-primary hover:underline inline-flex items-center gap-0.5">
            <span>Open floor map</span>
            <ChevronRight size={14} strokeWidth={1.5} />
          </Link>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
          {/* Chart: Table Status Donut */}
          <div className="bg-surface rounded-2xl border border-theme p-5 shadow-[0_1px_2px_rgba(0,0,0,0.04)] flex flex-col justify-between">
            <div>
              <h3 className="font-medium text-sm text-theme">
                Table states
              </h3>
              <p className="text-xs text-muted mt-0.5">
                Live status across all physical tables
              </p>
            </div>

            <div className="h-[212px] w-full relative my-auto">
              <ResponsiveContainer width="100%" height="100%">
                <PieChart>
                  <Pie
                    data={tableStatusBreakdown}
                    cx="50%"
                    cy="50%"
                    innerRadius={56}
                    outerRadius={80}
                    paddingAngle={3}
                    dataKey="count"
                  >
                    {tableStatusBreakdown.map((entry, index) => (
                      <Cell key={`table-cell-${index}`} fill={entry.color} />
                    ))}
                  </Pie>
                  <Tooltip content={<CustomChartTooltip suffix=" tables" />} />
                </PieChart>
              </ResponsiveContainer>
              <div className="absolute inset-0 flex flex-col items-center justify-center pointer-events-none">
                <span className="text-2xl font-medium font-mono-tabular text-theme">{kpi.totalTables}</span>
                <span className="text-xs text-muted">Tables</span>
              </div>
            </div>

            <div className="grid grid-cols-2 gap-2 pt-3 border-t border-theme-faded text-xs">
              {tableStatusBreakdown.map((item) => (
                <div key={item.name} className="flex items-center gap-2 min-w-0">
                  <span className="w-2 h-2 rounded-full shrink-0" style={{ backgroundColor: item.color }} />
                  <span className="text-secondary truncate">{item.name}</span>
                  <span className="font-medium font-mono-tabular text-theme ml-auto">{item.count}</span>
                </div>
              ))}
            </div>
          </div>

          {/* Chart: Section-wise Table Distribution */}
          <div className="lg:col-span-2 bg-surface rounded-2xl border border-theme p-5 shadow-[0_1px_2px_rgba(0,0,0,0.04)] flex flex-col justify-between">
            <div className="mb-4">
              <h3 className="font-medium text-sm text-theme">
                Tables and seating by zone
              </h3>
              <p className="text-xs text-muted mt-0.5">
                Table count and capacity per dining area
              </p>
            </div>

            <div className="h-[240px] w-full">
              {sectionDistribution.length === 0 ? (
                <div className="h-full flex items-center justify-center text-xs text-muted">
                  No floor sections configured
                </div>
              ) : (
                <ResponsiveContainer width="100%" height="100%">
                  <BarChart data={sectionDistribution} margin={{ top: 10, right: 10, left: -10, bottom: 0 }}>
                    <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="var(--color-border)" />
                    <XAxis
                      dataKey="section"
                      axisLine={false}
                      tickLine={false}
                      tick={{ fontSize: 11, fill: "var(--color-text-muted)" }}
                    />
                    <YAxis
                      axisLine={false}
                      tickLine={false}
                      tick={{ fontSize: 11, fill: "var(--color-text-muted)" }}
                    />
                    <Tooltip content={<CustomChartTooltip />} />
                    <Bar dataKey="totalTables" name="Tables" fill="#a89f93" radius={[4, 4, 0, 0]} maxBarSize={24} />
                    <Bar dataKey="totalCapacity" name="Seats" fill="#d9480f" radius={[4, 4, 0, 0]} maxBarSize={24} />
                  </BarChart>
                </ResponsiveContainer>
              )}
            </div>
          </div>
        </div>
      </div>

      {/* ─── MODULE 3: MENU & CULINARY ANALYTICS ────────────────────────── */}
      <div className="space-y-4">
        <div className="flex items-center justify-between">
          <h2 className="text-base font-medium text-theme">
            Menu performance
          </h2>
          <Link to="/menu" className="text-xs font-medium text-primary hover:underline inline-flex items-center gap-0.5">
            <span>Manage menu</span>
            <ChevronRight size={14} strokeWidth={1.5} />
          </Link>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
          {/* Chart: Menu Category Breakdown Donut */}
          <div className="bg-surface rounded-2xl border border-theme p-5 shadow-[0_1px_2px_rgba(0,0,0,0.04)] flex flex-col justify-between">
            <div>
              <h3 className="font-medium text-sm text-theme">
                Category distribution
              </h3>
              <p className="text-xs text-muted mt-0.5">
                Dishes per menu category
              </p>
            </div>

            <div className="h-[212px] w-full relative my-auto">
              <ResponsiveContainer width="100%" height="100%">
                <PieChart>
                  <Pie
                    data={categoryDistribution}
                    cx="50%"
                    cy="50%"
                    innerRadius={56}
                    outerRadius={80}
                    paddingAngle={3}
                    dataKey="count"
                  >
                    {categoryDistribution.map((entry, index) => (
                      <Cell key={`cat-cell-${index}`} fill={entry.color} />
                    ))}
                  </Pie>
                  <Tooltip content={<CustomChartTooltip suffix=" items" />} />
                </PieChart>
              </ResponsiveContainer>
              <div className="absolute inset-0 flex flex-col items-center justify-center pointer-events-none">
                <span className="text-2xl font-medium font-mono-tabular text-theme">{totalMenuItems}</span>
                <span className="text-xs text-muted">Dishes</span>
              </div>
            </div>

            <div className="grid grid-cols-2 gap-2 pt-3 border-t border-theme-faded text-xs">
              {categoryDistribution.slice(0, 4).map((item) => (
                <div key={item.name} className="flex items-center gap-2 min-w-0">
                  <span className="w-2 h-2 rounded-full shrink-0" style={{ backgroundColor: item.color }} />
                  <span className="text-secondary truncate">{item.name}</span>
                  <span className="font-medium font-mono-tabular text-theme ml-auto">{item.count}</span>
                </div>
              ))}
            </div>
          </div>

          {/* Chart: Dietary Distribution */}
          <div className="bg-surface rounded-2xl border border-theme p-5 shadow-[0_1px_2px_rgba(0,0,0,0.04)] flex flex-col justify-between">
            <div>
              <h3 className="font-medium text-sm text-theme">
                Dietary mix
              </h3>
              <p className="text-xs text-muted mt-0.5">
                Veg, non-veg and egg catalog breakdown
              </p>
            </div>

            <div className="h-[212px] w-full relative my-auto">
              <ResponsiveContainer width="100%" height="100%">
                <PieChart>
                  <Pie
                    data={foodTypeDistribution}
                    cx="50%"
                    cy="50%"
                    innerRadius={56}
                    outerRadius={80}
                    paddingAngle={3}
                    dataKey="count"
                  >
                    {foodTypeDistribution.map((entry, index) => (
                      <Cell key={`food-cell-${index}`} fill={entry.color} />
                    ))}
                  </Pie>
                  <Tooltip content={<CustomChartTooltip suffix=" dishes" />} />
                </PieChart>
              </ResponsiveContainer>
              <div className="absolute inset-0 flex flex-col items-center justify-center pointer-events-none">
                <span className="text-2xl font-medium font-mono-tabular text-theme">{kpi.availableDishes}</span>
                <span className="text-xs text-muted">Available</span>
              </div>
            </div>

            <div className="grid grid-cols-2 gap-2 pt-3 border-t border-theme-faded text-xs">
              {foodTypeDistribution.map((item) => (
                <div key={item.name} className="flex items-center gap-2 min-w-0">
                  <span className="w-2 h-2 rounded-full shrink-0" style={{ backgroundColor: item.color }} />
                  <span className="text-secondary truncate">{item.name}</span>
                  <span className="font-medium font-mono-tabular text-theme ml-auto">{item.count}</span>
                </div>
              ))}
            </div>
          </div>

          {/* Top 5 Best Selling Dishes */}
          <div className="bg-surface rounded-2xl border border-theme overflow-hidden shadow-[0_1px_2px_rgba(0,0,0,0.04)] flex flex-col">
            <div className="px-5 py-4 border-b border-theme">
              <h3 className="font-medium text-sm text-theme">
                Top ordered dishes
              </h3>
              <p className="text-xs text-muted mt-0.5">
                Ranked by cumulative order quantity
              </p>
            </div>

            <div className="divide-y divide-theme-faded flex-1">
              {topDishes.length === 0 ? (
                <div className="p-8 text-center text-muted text-xs">
                  No dish orders recorded
                </div>
              ) : (
                topDishes.map((dish, idx) => (
                  <div
                    key={dish.name + idx}
                    className="px-5 py-3 flex items-center justify-between gap-3 hover:bg-surface-raised/45 transition-colors duration-150"
                  >
                    <div className="flex items-center gap-2.5 min-w-0">
                      <span className="w-5 h-5 rounded-md bg-surface-raised border border-theme text-secondary text-xs font-mono-tabular font-medium flex items-center justify-center shrink-0">
                        {idx + 1}
                      </span>
                      <div className="min-w-0">
                        <p className="font-medium text-xs text-theme truncate flex items-center gap-1.5">
                          <span
                            className={`w-1.5 h-1.5 rounded-full shrink-0 ${
                              dish.isVegetarian ? "bg-[#16a34a]" : "bg-[#dc2626]"
                            }`}
                          />
                          <span>{dish.name}</span>
                        </p>
                        <p className="text-xs text-muted font-mono-tabular truncate mt-0.5">
                          {dish.category} · ₹{dish.price}
                        </p>
                      </div>
                    </div>

                    <div className="text-right shrink-0">
                      <span className="text-xs font-medium font-mono-tabular text-theme">
                        {dish.salesCount} sold
                      </span>
                      <p className="text-xs font-mono-tabular text-[#16a34a]">
                        ₹{dish.revenue ? dish.revenue.toLocaleString() : (dish.salesCount * dish.price).toLocaleString()}
                      </p>
                    </div>
                  </div>
                ))
              )}
            </div>
          </div>
        </div>
      </div>

      {/* ─── MODULE 4: PAYMENTS & BILLING MODES ─────────────────────────── */}
      <div className="space-y-4">
        <div className="flex items-center justify-between">
          <h2 className="text-base font-medium text-theme">
            Payments and settlement modes
          </h2>
          <Link to="/orders" className="text-xs font-medium text-primary hover:underline inline-flex items-center gap-0.5">
            <span>View settled bills</span>
            <ChevronRight size={14} strokeWidth={1.5} />
          </Link>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
          {/* Chart: Payment Mode Revenue Breakdown */}
          <div className="bg-surface rounded-2xl border border-theme p-5 shadow-[0_1px_2px_rgba(0,0,0,0.04)]">
            <h3 className="font-medium text-sm text-theme">Collection by method</h3>
            <p className="text-xs text-muted mt-0.5 mb-4">Revenue settled via Cash, UPI, Card and Online</p>

            <div className="h-[220px] w-full">
              {paymentModesBreakdown.length === 0 ? (
                <div className="h-full flex items-center justify-center text-xs text-muted">
                  No settled payments recorded
                </div>
              ) : (
                <ResponsiveContainer width="100%" height="100%">
                  <BarChart data={paymentModesBreakdown} margin={{ top: 10, right: 10, left: 0, bottom: 0 }}>
                    <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="var(--color-border)" />
                    <XAxis dataKey="method" axisLine={false} tickLine={false} tick={{ fontSize: 11, fill: "var(--color-text-muted)" }} />
                    <YAxis
                      axisLine={false}
                      tickLine={false}
                      tickFormatter={(val) => `₹${val}`}
                      tick={{ fontSize: 10, fill: "var(--color-text-muted)" }}
                    />
                    <Tooltip content={<CustomChartTooltip prefix="₹" />} />
                    <Bar dataKey="amount" name="Collected (₹)" radius={[4, 4, 0, 0]} maxBarSize={28}>
                      {paymentModesBreakdown.map((entry, index) => (
                        <Cell key={`pay-bar-${index}`} fill={entry.color} />
                      ))}
                    </Bar>
                  </BarChart>
                </ResponsiveContainer>
              )}
            </div>
          </div>

          {/* Payment Transactions Count */}
          <div className="bg-surface rounded-2xl border border-theme p-5 shadow-[0_1px_2px_rgba(0,0,0,0.04)] flex flex-col justify-between">
            <div>
              <h3 className="font-medium text-sm text-theme">Settlement share</h3>
              <p className="text-xs text-muted mt-0.5 mb-4">Breakdown of settled bills per channel</p>
            </div>

            <div className="space-y-3 my-auto">
              {paymentModesBreakdown.map((item) => (
                <div key={item.method} className="space-y-1.5">
                  <div className="flex items-center justify-between text-xs">
                    <span className="font-medium text-theme flex items-center gap-2">
                      <span className="w-2 h-2 rounded-full" style={{ backgroundColor: item.color }} />
                      {item.method}
                    </span>
                    <span className="font-medium font-mono-tabular text-theme">
                      {item.count} ({Math.round((item.amount / (kpi.allTimeRevenue || 1)) * 100)}%)
                    </span>
                  </div>
                  <div className="w-full h-1.5 rounded-full bg-surface-raised overflow-hidden">
                    <div
                      className="h-full rounded-full"
                      style={{
                        backgroundColor: item.color,
                        width: `${Math.min(100, Math.max(5, (item.amount / (kpi.allTimeRevenue || 1)) * 100))}%`,
                      }}
                    />
                  </div>
                </div>
              ))}
            </div>

            <div className="pt-3 mt-4 border-t border-theme-faded flex items-center justify-between text-xs text-secondary">
              <span>All-time settled volume</span>
              <span className="font-medium font-mono-tabular text-theme">{formatCurrency(kpi.allTimeRevenue)}</span>
            </div>
          </div>
        </div>
      </div>

      {/* ─── MODULE 5: CUSTOMER REVIEWS & FEEDBACK ──────────────────────── */}
      <div className="space-y-4">
        <div className="flex items-center justify-between">
          <h2 className="text-base font-medium text-theme">
            Customer reviews
          </h2>
          <Link to="/reviews" className="text-xs font-medium text-primary hover:underline inline-flex items-center gap-0.5">
            <span>View all reviews</span>
            <ChevronRight size={14} strokeWidth={1.5} />
          </Link>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
          {/* Chart: Star Rating Breakdown Bars */}
          <div className="lg:col-span-2 bg-surface rounded-2xl border border-theme p-5 shadow-[0_1px_2px_rgba(0,0,0,0.04)]">
            <div className="flex items-center justify-between mb-5">
              <div>
                <h3 className="font-medium text-sm text-theme">Rating distribution</h3>
                <p className="text-xs text-muted mt-0.5">1-star to 5-star feedback from diners</p>
              </div>
              <div className="text-right">
                <span className="text-2xl font-medium font-mono-tabular text-theme inline-flex items-center gap-1.5">
                  {kpi.averageRating}
                  <Star size={16} strokeWidth={1.5} className="text-amber-500 fill-amber-500" />
                </span>
                <p className="text-xs text-muted font-mono-tabular">{kpi.totalReviews} ratings</p>
              </div>
            </div>

            <div className="space-y-2.5">
              {ratingDistribution.map((item) => (
                <div key={item.star} className="flex items-center gap-3 text-xs">
                  <span className="w-14 font-mono-tabular text-theme shrink-0">{item.star}</span>
                  <div className="flex-1 h-2 rounded-full bg-surface-raised overflow-hidden">
                    <div
                      className="h-full bg-amber-500 rounded-full transition-[width] duration-300 ease-[cubic-bezier(0.22,1,0.36,1)]"
                      style={{ width: `${item.percentage}%` }}
                    />
                  </div>
                  <span className="w-16 text-right text-secondary font-mono-tabular shrink-0">
                    {item.count} ({item.percentage}%)
                  </span>
                </div>
              ))}
            </div>
          </div>

          {/* Quick Feedback Stream */}
          <div className="bg-surface rounded-2xl border border-theme p-5 shadow-[0_1px_2px_rgba(0,0,0,0.04)] flex flex-col justify-between">
            <div>
              <h3 className="font-medium text-sm text-theme">Recent feedback</h3>
              <p className="text-xs text-muted mt-0.5 mb-3">Submitted via table QR codes</p>
            </div>

            <div className="space-y-2.5 flex-1 overflow-y-auto max-h-[220px] pr-1">
              {recentReviews.length === 0 ? (
                <div className="text-center py-8 text-xs text-muted">
                  No customer reviews submitted
                </div>
              ) : (
                recentReviews.map((rev) => (
                  <div key={rev._id} className="p-3 rounded-xl border border-theme bg-theme space-y-1">
                    <div className="flex items-center justify-between gap-2">
                      <span className="font-medium text-xs text-theme truncate">{rev.customerName}</span>
                      <span className="text-amber-500 text-xs font-mono-tabular shrink-0">{rev.rating}/5</span>
                    </div>
                    <p className="text-xs text-secondary line-clamp-2">
                      &ldquo;{rev.comment || "Dined cleanly"}&rdquo;
                    </p>
                  </div>
                ))
              )}
            </div>

            <Link to="/reviews" className="pt-3 mt-3 border-t border-theme-faded text-xs font-medium text-primary hover:underline flex items-center justify-center gap-1">
              <span>Manage reviews</span>
              <ChevronRight size={13} strokeWidth={1.5} />
            </Link>
          </div>
        </div>
      </div>

      {/* ─── MODULE 6: WEBSITE INQUIRIES & MARKETING OFFERS ─────────────── */}
      <div className="space-y-4">
        <div className="flex items-center justify-between">
          <h2 className="text-base font-medium text-theme">
            Website inquiries and offers
          </h2>
          <div className="flex items-center gap-4">
            <Link to="/website" className="text-xs font-medium text-primary hover:underline">
              Website
            </Link>
            <Link to="/offers-promos" className="text-xs font-medium text-primary hover:underline">
              Offers &amp; promos
            </Link>
          </div>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
          {/* Website Inquiries Chart */}
          <div className="bg-surface rounded-2xl border border-theme p-5 shadow-[0_1px_2px_rgba(0,0,0,0.04)]">
            <div className="flex items-center justify-between mb-4">
              <div>
                <h3 className="font-medium text-sm text-theme">Customer inquiries</h3>
                <p className="text-xs text-muted mt-0.5">Submitted through your online portal</p>
              </div>
              <span className="px-2.5 py-0.5 rounded-md bg-surface-raised border border-theme text-secondary text-xs font-mono-tabular font-medium">
                {kpi.totalInquiries} total
              </span>
            </div>

            <div className="h-[200px] w-full">
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={inquiryStatusBreakdown} margin={{ top: 10, right: 10, left: -20, bottom: 0 }}>
                  <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="var(--color-border)" />
                  <XAxis dataKey="name" axisLine={false} tickLine={false} tick={{ fontSize: 11, fill: "var(--color-text-muted)" }} />
                  <YAxis axisLine={false} tickLine={false} tick={{ fontSize: 11, fill: "var(--color-text-muted)" }} />
                  <Tooltip content={<CustomChartTooltip suffix=" inquiries" />} />
                  <Bar dataKey="count" name="Inquiries" radius={[4, 4, 0, 0]} maxBarSize={28}>
                    {inquiryStatusBreakdown.map((entry, index) => (
                      <Cell key={`inq-cell-${index}`} fill={entry.color} />
                    ))}
                  </Bar>
                </BarChart>
              </ResponsiveContainer>
            </div>
          </div>

          {/* Promotional Offers Summary */}
          <div className="bg-surface rounded-2xl border border-theme p-5 shadow-[0_1px_2px_rgba(0,0,0,0.04)] flex flex-col justify-between">
            <div>
              <h3 className="font-medium text-sm text-theme">Campaign performance</h3>
              <p className="text-xs text-muted mt-0.5">Discount vouchers and promotional uptake</p>
            </div>

            <div className="grid grid-cols-2 gap-3 my-4">
              <div className="p-3.5 rounded-xl border border-theme bg-theme">
                <span className="text-xs text-muted">Active offers</span>
                <p className="text-xl font-medium font-mono-tabular text-theme mt-1">
                  {offersSummary.activeOffers} / {offersSummary.totalOffers}
                </p>
              </div>
              <div className="p-3.5 rounded-xl border border-theme bg-theme">
                <span className="text-xs text-muted">Times availed</span>
                <p className="text-xl font-medium font-mono-tabular text-theme mt-1">
                  {offersSummary.totalTimesAvailed.toLocaleString()}
                </p>
              </div>
              <div className="col-span-2 p-3.5 rounded-xl border border-theme bg-theme flex items-center justify-between">
                <span className="text-xs text-secondary">Total discounts granted</span>
                <span className="text-lg font-medium font-mono-tabular text-[#16a34a]">
                  ₹{offersSummary.totalDiscountGiven.toLocaleString()}
                </span>
              </div>
            </div>

            <Link to="/offers-promos" className="pt-3 border-t border-theme-faded text-xs font-medium text-primary hover:underline flex items-center justify-center gap-1">
              <span>Configure offers</span>
              <ChevronRight size={13} strokeWidth={1.5} />
            </Link>
          </div>
        </div>
      </div>

      {/* ─── LIVE OPERATIONAL FEEDS: ACTIVE TABLES & RECENT ORDERS ──────── */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* Table 1: Live Occupied Dining Tables */}
        <div className="bg-surface rounded-2xl border border-theme overflow-hidden shadow-[0_1px_2px_rgba(0,0,0,0.04)] flex flex-col">
          <div className="px-5 py-4 border-b border-theme flex items-center justify-between">
            <div>
              <h3 className="font-medium text-sm text-theme">
                Live seated tables
              </h3>
              <p className="text-xs text-muted mt-0.5">
                Tables currently occupied with open bills
              </p>
            </div>
            <Link to="/floor-map" className="text-xs font-medium text-primary hover:underline inline-flex items-center gap-0.5 shrink-0">
              <span>Floor map</span>
              <ChevronRight size={14} strokeWidth={1.5} />
            </Link>
          </div>

          <div className="divide-y divide-theme-faded flex-1">
            {activeSessions.length === 0 ? (
              <div className="p-8 text-center text-muted text-xs">
                No active dining sessions. All tables are open
              </div>
            ) : (
              activeSessions.map((s) => (
                <div
                  key={s._id}
                  className="px-5 py-3 flex items-center justify-between gap-3 hover:bg-surface-raised/45 transition-colors duration-150"
                >
                  <div className="min-w-0">
                    <p className="font-medium text-sm text-theme truncate flex items-center gap-2">
                      <span className="px-2 py-0.5 rounded-md bg-surface-raised border border-theme text-theme font-mono-tabular text-xs">
                        {s.tableName}
                      </span>
                      <span>{s.customerName}</span>
                    </p>
                    <p className="text-xs text-muted font-mono-tabular truncate mt-1">
                      {s.itemCount} items · {s.elapsedMins}m ago
                    </p>
                  </div>

                  <div className="text-right shrink-0">
                    <p className="font-medium font-mono-tabular text-xs text-theme">
                      ₹{s.totalAmount.toLocaleString()}
                    </p>
                    <span className="inline-flex items-center gap-1.5 text-xs text-secondary mt-1">
                      <span className="w-1.5 h-1.5 rounded-full bg-blue-500" />
                      Active
                    </span>
                  </div>
                </div>
              ))
            )}
          </div>
        </div>

        {/* Table 2: Recent Kitchen Order Tickets (KOT) */}
        <div className="bg-surface rounded-2xl border border-theme overflow-hidden shadow-[0_1px_2px_rgba(0,0,0,0.04)] flex flex-col">
          <div className="px-5 py-4 border-b border-theme flex items-center justify-between">
            <div>
              <h3 className="font-medium text-sm text-theme">
                Recent kitchen tickets
              </h3>
              <p className="text-xs text-muted mt-0.5">
                Latest orders placed via QR or staff
              </p>
            </div>
            <Link to="/orders" className="text-xs font-medium text-primary hover:underline inline-flex items-center gap-0.5 shrink-0">
              <span>View orders</span>
              <ChevronRight size={14} strokeWidth={1.5} />
            </Link>
          </div>

          <div className="divide-y divide-theme-faded flex-1">
            {recentOrders.length === 0 ? (
              <div className="p-8 text-center text-muted text-xs">
                No orders recorded yet
              </div>
            ) : (
              recentOrders.map((order) => (
                <div
                  key={order._id}
                  className="px-5 py-3 flex items-center justify-between gap-3 hover:bg-surface-raised/45 transition-colors duration-150"
                >
                  <div className="min-w-0">
                    <p className="font-medium text-sm text-theme truncate flex items-center gap-2">
                      <span className="font-mono-tabular text-xs text-primary">{order.tableName}</span>
                      <span className="text-muted">·</span>
                      <span className="truncate text-xs">{order.itemsPreview}</span>
                    </p>
                    <p className="text-xs text-muted mt-0.5">
                      {formatDistanceToNow(new Date(order.createdAt), { addSuffix: true })}
                    </p>
                  </div>

                  <div className="text-right shrink-0">
                    <p className="font-medium font-mono-tabular text-xs text-theme">
                      ₹{order.total.toLocaleString()}
                    </p>
                    <span className="inline-flex items-center gap-1.5 text-xs text-secondary mt-1">
                      <span
                        className={`w-1.5 h-1.5 rounded-full ${
                          order.status === "completed" || order.status === "served"
                            ? "bg-[#16a34a]"
                            : order.status === "processing" || order.status === "cooking"
                            ? "bg-amber-500"
                            : "bg-blue-500"
                        }`}
                      />
                      <span className="capitalize">{order.status}</span>
                    </span>
                  </div>
                </div>
              ))
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
