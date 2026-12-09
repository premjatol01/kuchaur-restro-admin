import { useEffect, useState, useMemo } from "react";
import { Link } from "react-router-dom";
import {
  TrendingUp,
  IndianRupee,
  UtensilsCrossed,
  Users,
  Star,
  Clock,
  ArrowUpRight,
  ArrowDownRight,
  RefreshCw,
  ChevronRight,
  QrCode,
  Flame,
  ChefHat,
  MessageSquare,
  Sparkles,
  Layers,
  CircleDot,
  CreditCard,
  Tag,
  Globe,
  CheckCircle2,
  AlertCircle,
  ShoppingBag,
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

function CustomChartTooltip({ active, payload, label, prefix = "", suffix = "" }) {
  if (active && payload && payload.length) {
    return (
      <div className="bg-surface border border-theme p-3 rounded-xl shadow-xl text-xs space-y-1.5 backdrop-blur-md">
        <p className="font-bold text-theme">{label}</p>
        {payload.map((entry, index) => (
          <div key={`item-${index}`} className="flex items-center gap-2">
            <span
              className="w-2.5 h-2.5 rounded-full shrink-0"
              style={{ backgroundColor: entry.color || entry.fill }}
            />
            <span className="text-secondary">{entry.name}:</span>
            <span className="font-semibold text-theme">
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
      <div className="flex flex-col items-center justify-center min-h-[60vh] space-y-4">
        <div className="w-12 h-12 rounded-2xl bg-primary/10 text-primary flex items-center justify-center animate-spin">
          <RefreshCw size={24} />
        </div>
        <p className="text-sm font-semibold text-theme">Loading dynamic restaurant operations data...</p>
        <p className="text-xs text-secondary">Aggregating live orders, tables, menu, reviews, and inquiries from database</p>
      </div>
    );
  }

  return (
    <div className="space-y-6 pb-12">
      {error && (
        <div className="p-4 rounded-xl bg-red-500/10 border border-red-500/20 text-red-600 text-xs flex items-center justify-between">
          <span className="flex items-center gap-2">
            <AlertCircle size={16} /> {error}
          </span>
          <button
            onClick={() => fetchAnalytics(true)}
            className="underline font-bold cursor-pointer hover:text-red-700"
          >
            Retry
          </button>
        </div>
      )}

      {/* ─── 1. TOP KPI SUMMARY CARDS ─────────────────────────────────── */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        {/* KPI 1: Today's Revenue */}
        <div className="bg-surface rounded-2xl border border-theme p-4.5 shadow-xs relative overflow-hidden group hover:border-primary/40 transition-colors">
          <div className="flex items-center justify-between">
            <span className="text-xs font-bold text-secondary uppercase tracking-wider">
              Today&apos;s Revenue
            </span>
            <div className="w-10 h-10 rounded-xl bg-emerald-500/10 text-emerald-600 flex items-center justify-center">
              <IndianRupee size={20} />
            </div>
          </div>
          <div className="mt-3">
            <div className="flex items-baseline gap-2">
              <p className="text-2xl font-black text-theme tracking-tight">
                ₹{kpi.todayRevenue.toLocaleString()}
              </p>
              {revenueGrowthPct !== 0 && (
                <span
                  className={`text-xs font-bold flex items-center ${
                    revenueGrowthPct >= 0 ? "text-emerald-600" : "text-red-500"
                  }`}
                >
                  {revenueGrowthPct >= 0 ? <ArrowUpRight size={14} /> : <ArrowDownRight size={14} />}
                  {revenueGrowthPct > 0 ? `+${revenueGrowthPct}%` : `${revenueGrowthPct}%`}
                </span>
              )}
            </div>
            <div className="flex items-center justify-between mt-2 pt-2 border-t border-theme/60 text-xs">
              <span className="text-secondary">Avg Order Value:</span>
              <span className="font-bold text-theme">₹{kpi.todayAvgOrderValue}</span>
            </div>
          </div>
        </div>

        {/* KPI 2: Today's Orders */}
        <div className="bg-surface rounded-2xl border border-theme p-4.5 shadow-xs relative overflow-hidden group hover:border-primary/40 transition-colors">
          <div className="flex items-center justify-between">
            <span className="text-xs font-bold text-secondary uppercase tracking-wider">
              Orders Placed Today
            </span>
            <div className="w-10 h-10 rounded-xl bg-primary/10 text-primary flex items-center justify-center">
              <UtensilsCrossed size={20} />
            </div>
          </div>
          <div className="mt-3">
            <div className="flex items-baseline gap-2">
              <p className="text-2xl font-black text-theme tracking-tight">
                {kpi.todayOrders} Orders
              </p>
              {kpi.pendingKOT > 0 && (
                <span className="text-[10px] font-extrabold uppercase px-1.5 py-0.5 rounded bg-amber-500/10 text-amber-600 border border-amber-500/20">
                  {kpi.pendingKOT} in Kitchen
                </span>
              )}
            </div>
            <div className="flex items-center justify-between mt-2 pt-2 border-t border-theme/60 text-xs">
              <span className="text-secondary">All-time volume:</span>
              <span className="font-bold text-theme">{kpi.allTimeOrders} total</span>
            </div>
          </div>
        </div>

        {/* KPI 3: Table Occupancy Rate */}
        <div className="bg-surface rounded-2xl border border-theme p-4.5 shadow-xs relative overflow-hidden group hover:border-primary/40 transition-colors">
          <div className="flex items-center justify-between">
            <span className="text-xs font-bold text-secondary uppercase tracking-wider">
              Floor Occupancy
            </span>
            <div className="w-10 h-10 rounded-xl bg-blue-500/10 text-blue-600 flex items-center justify-center">
              <Users size={20} />
            </div>
          </div>
          <div className="mt-3">
            <div className="flex items-baseline gap-2">
              <p className="text-2xl font-black text-theme tracking-tight">
                {kpi.occupancyRate}%
              </p>
              <span className="text-xs font-bold text-blue-600">
                {kpi.activeTables} of {kpi.totalTables} Tables
              </span>
            </div>
            <div className="flex items-center justify-between mt-2 pt-2 border-t border-theme/60 text-xs">
              <span className="text-secondary">Capacity:</span>
              <span className="font-bold text-theme">
                {kpi.occupiedSeatCapacity} / {kpi.totalSeatCapacity} Seats
              </span>
            </div>
          </div>
        </div>

        {/* KPI 4: Diner Rating & Reach */}
        <div className="bg-surface rounded-2xl border border-theme p-4.5 shadow-xs relative overflow-hidden group hover:border-primary/40 transition-colors">
          <div className="flex items-center justify-between">
            <span className="text-xs font-bold text-secondary uppercase tracking-wider">
              Diner Rating &amp; Reach
            </span>
            <div className="w-10 h-10 rounded-xl bg-amber-500/10 text-amber-600 flex items-center justify-center">
              <Star size={20} />
            </div>
          </div>
          <div className="mt-3">
            <div className="flex items-baseline gap-2">
              <p className="text-2xl font-black text-theme tracking-tight">
                ⭐ {kpi.averageRating}
              </p>
              <span className="text-xs text-secondary font-medium">({kpi.totalReviews} reviews)</span>
            </div>
            <div className="flex items-center justify-between mt-2 pt-2 border-t border-theme/60 text-xs">
              <span className="text-secondary">Unique Diners Served:</span>
              <span className="font-bold text-theme">{kpi.totalDiners} customers</span>
            </div>
          </div>
        </div>
      </div>

      {/* ─── MODULE 1: ORDERS & REVENUE GRAPHS ──────────────────────────── */}
      <div className="space-y-4">
        <div className="flex items-center justify-between">
          <h2 className="text-base font-bold text-theme flex items-center gap-2">
            <ShoppingBag size={18} className="text-emerald-600" />
            <span>Orders &amp; Sales Velocity</span>
          </h2>
          <Link to="/orders" className="text-xs font-semibold text-primary hover:underline flex items-center gap-0.5">
            <span>View Orders Module</span>
            <ChevronRight size={14} />
          </Link>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
          {/* Chart: Sales Revenue Curve with Timeframe Toggle */}
          <div className="lg:col-span-2 bg-surface rounded-2xl border border-theme p-5 shadow-xs flex flex-col justify-between">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 mb-4">
              <div>
                <h3 className="font-bold text-sm text-theme flex items-center gap-2">
                  <TrendingUp size={16} className="text-emerald-600" />
                  <span>Revenue &amp; Order Trends</span>
                </h3>
                <p className="text-xs text-secondary mt-0.5">
                  Real daily turnover generated from completed and live orders
                </p>
              </div>

              <div className="flex items-center gap-2 bg-theme/5 p-1 rounded-xl border border-theme/40">
                <button
                  onClick={() => setSalesTimeframe("7d")}
                  className={`px-3 py-1 text-xs font-bold rounded-lg transition-colors ${
                    salesTimeframe === "7d" ? "bg-primary text-white shadow-xs" : "text-secondary hover:text-theme"
                  }`}
                >
                  7 Days
                </button>
                <button
                  onClick={() => setSalesTimeframe("30d")}
                  className={`px-3 py-1 text-xs font-bold rounded-lg transition-colors ${
                    salesTimeframe === "30d" ? "bg-primary text-white shadow-xs" : "text-secondary hover:text-theme"
                  }`}
                >
                  30 Days
                </button>
              </div>
            </div>

            <div className="h-[280px] w-full pt-2">
              <ResponsiveContainer width="100%" height="100%">
                <AreaChart data={currentSalesData} margin={{ top: 10, right: 10, left: -10, bottom: 0 }}>
                  <defs>
                    <linearGradient id="revenueVelocityGradient" x1="0" y1="0" x2="0" y2="1">
                      <stop offset="5%" stopColor="#10b981" stopOpacity={0.4} />
                      <stop offset="95%" stopColor="#10b981" stopOpacity={0.0} />
                    </linearGradient>
                  </defs>
                  <CartesianGrid strokeDasharray="3 3" vertical={false} opacity={0.15} />
                  <XAxis
                    dataKey="date"
                    axisLine={false}
                    tickLine={false}
                    tick={{ fontSize: 11, fill: "var(--color-text-secondary, #786154)" }}
                  />
                  <YAxis
                    axisLine={false}
                    tickLine={false}
                    tickFormatter={(val) => `₹${val >= 1000 ? `${(val / 1000).toFixed(0)}k` : val}`}
                    tick={{ fontSize: 11, fill: "var(--color-text-secondary, #786154)" }}
                  />
                  <Tooltip content={<CustomChartTooltip prefix="₹" />} />
                  <Area
                    type="monotone"
                    dataKey="revenue"
                    name="Revenue"
                    stroke="#10b981"
                    strokeWidth={3}
                    fillOpacity={1}
                    fill="url(#revenueVelocityGradient)"
                  />
                </AreaChart>
              </ResponsiveContainer>
            </div>
          </div>

          {/* Chart: Order Source Breakdown (QR Scan vs Manual Waiter) */}
          <div className="bg-surface rounded-2xl border border-theme p-5 shadow-xs flex flex-col justify-between">
            <div>
              <h3 className="font-bold text-sm text-theme flex items-center gap-2">
                <QrCode size={16} className="text-primary" />
                <span>Order Source Channels</span>
              </h3>
              <p className="text-xs text-secondary mt-0.5">
                QR scan self-ordering vs manual waiter entry
              </p>
            </div>

            <div className="h-[210px] w-full relative my-auto">
              <ResponsiveContainer width="100%" height="100%">
                <PieChart>
                  <Pie
                    data={orderSourceBreakdown}
                    cx="50%"
                    cy="50%"
                    innerRadius={55}
                    outerRadius={80}
                    paddingAngle={4}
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
                <span className="text-2xl font-black text-theme">{kpi.allTimeOrders}</span>
                <span className="text-[10px] text-secondary font-bold uppercase">Total Orders</span>
              </div>
            </div>

            <div className="grid grid-cols-2 gap-2 pt-2 border-t border-theme/60 text-xs">
              {orderSourceBreakdown.map((item) => (
                <div key={item.name} className="flex items-center gap-2">
                  <span className="w-2.5 h-2.5 rounded-full shrink-0" style={{ backgroundColor: item.color }} />
                  <span className="text-secondary truncate">{item.name}:</span>
                  <span className="font-bold text-theme ml-auto">{item.count}</span>
                </div>
              ))}
            </div>
          </div>
        </div>

        {/* Secondary Orders Row: Rush Hours & Order Status Breakdown */}
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
          {/* Chart: Hourly Rush Flow */}
          <div className="bg-surface rounded-2xl border border-theme p-5 shadow-xs">
            <div className="flex items-center justify-between mb-4">
              <div>
                <h3 className="font-bold text-sm text-theme flex items-center gap-2">
                  <Clock size={16} className="text-amber-500" />
                  <span>Hourly Dining Rush Flow</span>
                </h3>
                <p className="text-xs text-secondary mt-0.5">
                  Orders received per hour of the day (Lunch &amp; Dinner peaks)
                </p>
              </div>
            </div>

            <div className="h-[240px] w-full">
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={hourlyFlow} margin={{ top: 10, right: 10, left: -20, bottom: 0 }}>
                  <CartesianGrid strokeDasharray="3 3" vertical={false} opacity={0.15} />
                  <XAxis
                    dataKey="hour"
                    axisLine={false}
                    tickLine={false}
                    tick={{ fontSize: 10, fill: "var(--color-text-secondary, #786154)" }}
                  />
                  <YAxis
                    axisLine={false}
                    tickLine={false}
                    tick={{ fontSize: 10, fill: "var(--color-text-secondary, #786154)" }}
                  />
                  <Tooltip content={<CustomChartTooltip suffix=" orders" />} />
                  <Bar dataKey="orders" name="Orders Count" fill="#d9480f" radius={[4, 4, 0, 0]} maxBarSize={22} />
                </BarChart>
              </ResponsiveContainer>
            </div>
          </div>

          {/* Chart: Order Status Breakdown */}
          <div className="bg-surface rounded-2xl border border-theme p-5 shadow-xs">
            <div className="flex items-center justify-between mb-4">
              <div>
                <h3 className="font-bold text-sm text-theme flex items-center gap-2">
                  <CheckCircle2 size={16} className="text-emerald-600" />
                  <span>Kitchen &amp; Order Status Breakdown</span>
                </h3>
                <p className="text-xs text-secondary mt-0.5">
                  Distribution of active and fulfilled kitchen order tickets
                </p>
              </div>
            </div>

            <div className="h-[240px] w-full">
              <ResponsiveContainer width="100%" height="100%">
                <BarChart
                  data={orderStatusBreakdown}
                  layout="vertical"
                  margin={{ top: 10, right: 20, left: 20, bottom: 0 }}
                >
                  <CartesianGrid strokeDasharray="3 3" horizontal={false} opacity={0.15} />
                  <XAxis type="number" axisLine={false} tickLine={false} tick={{ fontSize: 10 }} />
                  <YAxis
                    dataKey="name"
                    type="category"
                    axisLine={false}
                    tickLine={false}
                    tick={{ fontSize: 11, fill: "var(--color-text-theme)" }}
                    width={80}
                  />
                  <Tooltip content={<CustomChartTooltip suffix=" orders" />} />
                  <Bar dataKey="count" name="Orders" radius={[0, 6, 6, 0]} maxBarSize={20}>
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
          <h2 className="text-base font-bold text-theme flex items-center gap-2">
            <Users size={18} className="text-blue-600" />
            <span>Floor &amp; Table Operations</span>
          </h2>
          <Link to="/tables" className="text-xs font-semibold text-primary hover:underline flex items-center gap-0.5">
            <span>Open Floor Map</span>
            <ChevronRight size={14} />
          </Link>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
          {/* Chart: Table Status Donut (Free, Dining, Billed, Inactive) */}
          <div className="bg-surface rounded-2xl border border-theme p-5 shadow-xs flex flex-col justify-between">
            <div>
              <h3 className="font-bold text-sm text-theme flex items-center gap-2">
                <CircleDot size={16} className="text-blue-500" />
                <span>Real-time Table States</span>
              </h3>
              <p className="text-xs text-secondary mt-0.5">
                Live occupancy across all physical tables
              </p>
            </div>

            <div className="h-[210px] w-full relative my-auto">
              <ResponsiveContainer width="100%" height="100%">
                <PieChart>
                  <Pie
                    data={tableStatusBreakdown}
                    cx="50%"
                    cy="50%"
                    innerRadius={55}
                    outerRadius={80}
                    paddingAngle={4}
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
                <span className="text-2xl font-black text-theme">{kpi.totalTables}</span>
                <span className="text-[10px] text-secondary font-bold uppercase">Tables</span>
              </div>
            </div>

            <div className="grid grid-cols-2 gap-2 pt-2 border-t border-theme/60 text-xs">
              {tableStatusBreakdown.map((item) => (
                <div key={item.name} className="flex items-center gap-2">
                  <span className="w-2.5 h-2.5 rounded-full shrink-0" style={{ backgroundColor: item.color }} />
                  <span className="text-secondary truncate">{item.name}:</span>
                  <span className="font-bold text-theme ml-auto">{item.count}</span>
                </div>
              ))}
            </div>
          </div>

          {/* Chart: Section-wise Table Distribution */}
          <div className="lg:col-span-2 bg-surface rounded-2xl border border-theme p-5 shadow-xs flex flex-col justify-between">
            <div className="flex items-center justify-between mb-4">
              <div>
                <h3 className="font-bold text-sm text-theme flex items-center gap-2">
                  <Layers size={16} className="text-primary" />
                  <span>Section-wise Table &amp; Capacity Distribution</span>
                </h3>
                <p className="text-xs text-secondary mt-0.5">
                  Tables and guest capacity allocated across restaurant zones
                </p>
              </div>
            </div>

            <div className="h-[240px] w-full">
              {sectionDistribution.length === 0 ? (
                <div className="h-full flex items-center justify-center text-xs text-secondary">
                  No floor sections configured yet.
                </div>
              ) : (
                <ResponsiveContainer width="100%" height="100%">
                  <BarChart data={sectionDistribution} margin={{ top: 10, right: 10, left: -10, bottom: 0 }}>
                    <CartesianGrid strokeDasharray="3 3" vertical={false} opacity={0.15} />
                    <XAxis
                      dataKey="section"
                      axisLine={false}
                      tickLine={false}
                      tick={{ fontSize: 11, fill: "var(--color-text-secondary, #786154)" }}
                    />
                    <YAxis
                      axisLine={false}
                      tickLine={false}
                      tick={{ fontSize: 11, fill: "var(--color-text-secondary, #786154)" }}
                    />
                    <Tooltip content={<CustomChartTooltip />} />
                    <Bar dataKey="totalTables" name="Tables" fill="#3b82f6" radius={[4, 4, 0, 0]} maxBarSize={28} />
                    <Bar dataKey="totalCapacity" name="Total Seats" fill="#10b981" radius={[4, 4, 0, 0]} maxBarSize={28} />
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
          <h2 className="text-base font-bold text-theme flex items-center gap-2">
            <UtensilsCrossed size={18} className="text-primary" />
            <span>Menu &amp; Culinary Performance</span>
          </h2>
          <Link to="/menu" className="text-xs font-semibold text-primary hover:underline flex items-center gap-0.5">
            <span>Manage Menu</span>
            <ChevronRight size={14} />
          </Link>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
          {/* Chart: Menu Category Breakdown Donut */}
          <div className="bg-surface rounded-2xl border border-theme p-5 shadow-xs flex flex-col justify-between">
            <div>
              <h3 className="font-bold text-sm text-theme flex items-center gap-2">
                <Layers size={16} className="text-primary" />
                <span>Category Item Distribution</span>
              </h3>
              <p className="text-xs text-secondary mt-0.5">
                Item count across catalog categories
              </p>
            </div>

            <div className="h-[210px] w-full relative my-auto">
              <ResponsiveContainer width="100%" height="100%">
                <PieChart>
                  <Pie
                    data={categoryDistribution}
                    cx="50%"
                    cy="50%"
                    innerRadius={55}
                    outerRadius={80}
                    paddingAngle={4}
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
                <span className="text-2xl font-black text-theme">{totalMenuItems}</span>
                <span className="text-[10px] text-secondary font-bold uppercase">Dishes</span>
              </div>
            </div>

            <div className="grid grid-cols-2 gap-2 pt-2 border-t border-theme/60 text-xs">
              {categoryDistribution.slice(0, 4).map((item) => (
                <div key={item.name} className="flex items-center gap-2">
                  <span className="w-2.5 h-2.5 rounded-full shrink-0" style={{ backgroundColor: item.color }} />
                  <span className="text-secondary truncate">{item.name}:</span>
                  <span className="font-bold text-theme ml-auto">{item.count}</span>
                </div>
              ))}
            </div>
          </div>

          {/* Chart: Dietary Distribution (Veg vs Non-Veg vs Egg) */}
          <div className="bg-surface rounded-2xl border border-theme p-5 shadow-xs flex flex-col justify-between">
            <div>
              <h3 className="font-bold text-sm text-theme flex items-center gap-2">
                <Sparkles size={16} className="text-emerald-600" />
                <span>Dietary Preferences Mix</span>
              </h3>
              <p className="text-xs text-secondary mt-0.5">
                Vegetarian, Non-Veg and Egg dishes in menu
              </p>
            </div>

            <div className="h-[210px] w-full relative my-auto">
              <ResponsiveContainer width="100%" height="100%">
                <PieChart>
                  <Pie
                    data={foodTypeDistribution}
                    cx="50%"
                    cy="50%"
                    innerRadius={55}
                    outerRadius={80}
                    paddingAngle={4}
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
                <span className="text-2xl font-black text-theme">{kpi.availableDishes}</span>
                <span className="text-[10px] text-secondary font-bold uppercase">Available</span>
              </div>
            </div>

            <div className="grid grid-cols-2 gap-2 pt-2 border-t border-theme/60 text-xs">
              {foodTypeDistribution.map((item) => (
                <div key={item.name} className="flex items-center gap-2">
                  <span className="w-2.5 h-2.5 rounded-full shrink-0" style={{ backgroundColor: item.color }} />
                  <span className="text-secondary truncate">{item.name}:</span>
                  <span className="font-bold text-theme ml-auto">{item.count}</span>
                </div>
              ))}
            </div>
          </div>

          {/* Top 5 Best Selling Dishes (Aggregated from real orders) */}
          <div className="bg-surface rounded-2xl border border-theme overflow-hidden shadow-xs flex flex-col">
            <div className="p-4 border-b border-theme flex items-center justify-between bg-surface-secondary/30">
              <div>
                <h3 className="font-bold text-sm text-theme flex items-center gap-2">
                  <Flame size={16} className="text-primary" />
                  <span>Top-Ordered Dishes</span>
                </h3>
                <p className="text-[11px] text-secondary">
                  Driving highest quantity from customer orders
                </p>
              </div>
            </div>

            <div className="divide-y divide-theme/60 flex-1">
              {topDishes.length === 0 ? (
                <div className="p-8 text-center text-secondary text-xs">
                  No dish orders recorded yet.
                </div>
              ) : (
                topDishes.map((dish, idx) => (
                  <div
                    key={dish.name + idx}
                    className="p-3 flex items-center justify-between gap-3 hover:bg-surface-secondary/40 transition-colors"
                  >
                    <div className="flex items-center gap-2.5 min-w-0">
                      <span className="w-5 h-5 rounded bg-surface-secondary text-secondary text-xs font-bold flex items-center justify-center shrink-0">
                        #{idx + 1}
                      </span>
                      <div className="min-w-0">
                        <p className="font-bold text-xs text-theme truncate flex items-center gap-1.5">
                          <span
                            className={`w-2 h-2 rounded-full shrink-0 ${
                              dish.isVegetarian ? "bg-green-600" : "bg-red-600"
                            }`}
                          />
                          <span>{dish.name}</span>
                        </p>
                        <p className="text-[10px] text-secondary truncate mt-0.5">
                          {dish.category} • ₹{dish.price}
                        </p>
                      </div>
                    </div>

                    <div className="text-right shrink-0">
                      <span className="text-xs font-bold text-theme">
                        {dish.salesCount} sold
                      </span>
                      <p className="text-[10px] text-emerald-600 font-bold">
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
          <h2 className="text-base font-bold text-theme flex items-center gap-2">
            <CreditCard size={18} className="text-indigo-600" />
            <span>Payments &amp; Settlement Modes</span>
          </h2>
          <Link to="/orders" className="text-xs font-semibold text-primary hover:underline flex items-center gap-0.5">
            <span>View Settled Bills</span>
            <ChevronRight size={14} />
          </Link>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
          {/* Chart: Payment Mode Revenue Breakdown */}
          <div className="bg-surface rounded-2xl border border-theme p-5 shadow-xs">
            <h3 className="font-bold text-sm text-theme mb-1">Settlement Collection by Method</h3>
            <p className="text-xs text-secondary mb-4">Total revenue collected via Cash, UPI, Card, and Online</p>

            <div className="h-[220px] w-full">
              {paymentModesBreakdown.length === 0 ? (
                <div className="h-full flex items-center justify-center text-xs text-secondary">
                  No settled payments recorded yet.
                </div>
              ) : (
                <ResponsiveContainer width="100%" height="100%">
                  <BarChart data={paymentModesBreakdown} margin={{ top: 10, right: 10, left: 0, bottom: 0 }}>
                    <CartesianGrid strokeDasharray="3 3" vertical={false} opacity={0.15} />
                    <XAxis dataKey="method" axisLine={false} tickLine={false} tick={{ fontSize: 11 }} />
                    <YAxis
                      axisLine={false}
                      tickLine={false}
                      tickFormatter={(val) => `₹${val}`}
                      tick={{ fontSize: 10 }}
                    />
                    <Tooltip content={<CustomChartTooltip prefix="₹" />} />
                    <Bar dataKey="amount" name="Collected (₹)" radius={[6, 6, 0, 0]} maxBarSize={32}>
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
          <div className="bg-surface rounded-2xl border border-theme p-5 shadow-xs flex flex-col justify-between">
            <div>
              <h3 className="font-bold text-sm text-theme mb-1">Transaction Share by Payment Channel</h3>
              <p className="text-xs text-secondary mb-3">Count of diners opting for each payment method</p>
            </div>

            <div className="space-y-3 my-auto">
              {paymentModesBreakdown.map((item) => (
                <div key={item.method} className="space-y-1">
                  <div className="flex items-center justify-between text-xs">
                    <span className="font-semibold text-theme flex items-center gap-1.5">
                      <span className="w-2.5 h-2.5 rounded-full" style={{ backgroundColor: item.color }} />
                      {item.method}
                    </span>
                    <span className="font-bold text-theme">
                      {item.count} settlements ({Math.round((item.amount / (kpi.allTimeRevenue || 1)) * 100)}%)
                    </span>
                  </div>
                  <div className="w-full h-2 rounded-full bg-theme/10 overflow-hidden">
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

            <div className="pt-3 border-t border-theme/60 flex items-center justify-between text-xs text-secondary">
              <span>All-time Settled Volume:</span>
              <span className="font-bold text-theme">₹{kpi.allTimeRevenue.toLocaleString()}</span>
            </div>
          </div>
        </div>
      </div>

      {/* ─── MODULE 5: CUSTOMER REVIEWS & FEEDBACK ──────────────────────── */}
      <div className="space-y-4">
        <div className="flex items-center justify-between">
          <h2 className="text-base font-bold text-theme flex items-center gap-2">
            <Star size={18} className="text-amber-500" />
            <span>Customer Reviews &amp; Rating Distribution</span>
          </h2>
          <Link to="/reviews" className="text-xs font-semibold text-primary hover:underline flex items-center gap-0.5">
            <span>View All Reviews</span>
            <ChevronRight size={14} />
          </Link>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
          {/* Chart: Star Rating Breakdown Bars */}
          <div className="lg:col-span-2 bg-surface rounded-2xl border border-theme p-5 shadow-xs">
            <div className="flex items-center justify-between mb-4">
              <div>
                <h3 className="font-bold text-sm text-theme">Star Rating Breakdown</h3>
                <p className="text-xs text-secondary mt-0.5">Distribution of 1-star to 5-star reviews from diners</p>
              </div>
              <div className="text-right">
                <span className="text-2xl font-black text-amber-500">⭐ {kpi.averageRating}</span>
                <p className="text-[11px] text-secondary">{kpi.totalReviews} total ratings</p>
              </div>
            </div>

            <div className="space-y-2.5">
              {ratingDistribution.map((item) => (
                <div key={item.star} className="flex items-center gap-3 text-xs">
                  <span className="w-16 font-semibold text-theme shrink-0">{item.star}</span>
                  <div className="flex-1 h-3 rounded-full bg-theme/10 overflow-hidden">
                    <div
                      className="h-full bg-amber-500 rounded-full transition-all duration-300"
                      style={{ width: `${item.percentage}%` }}
                    />
                  </div>
                  <span className="w-12 text-right text-secondary font-bold shrink-0">
                    {item.count} ({item.percentage}%)
                  </span>
                </div>
              ))}
            </div>
          </div>

          {/* Quick Feedback Stream */}
          <div className="bg-surface rounded-2xl border border-theme p-5 shadow-xs flex flex-col justify-between">
            <div>
              <h3 className="font-bold text-sm text-theme mb-1">Recent Diner Feedback</h3>
              <p className="text-xs text-secondary mb-3">Submitted directly from table QR codes</p>
            </div>

            <div className="space-y-3 flex-1 overflow-y-auto max-h-[220px] pr-1">
              {recentReviews.length === 0 ? (
                <div className="text-center py-8 text-xs text-secondary">
                  No customer reviews submitted yet.
                </div>
              ) : (
                recentReviews.map((rev) => (
                  <div key={rev._id} className="p-2.5 rounded-xl border border-theme bg-surface-secondary/30 space-y-1">
                    <div className="flex items-center justify-between">
                      <span className="font-bold text-xs text-theme">{rev.customerName}</span>
                      <span className="text-amber-500 text-xs font-bold">{"★".repeat(rev.rating)}</span>
                    </div>
                    <p className="text-[11px] text-secondary line-clamp-2 italic">
                      &ldquo;{rev.comment || "Great dining experience!"}&rdquo;
                    </p>
                  </div>
                ))
              )}
            </div>

            <Link to="/reviews" className="pt-3 border-t border-theme/60 text-xs font-semibold text-primary hover:underline flex items-center justify-center gap-1">
              <span>Manage Public Reviews</span>
              <ChevronRight size={13} />
            </Link>
          </div>
        </div>
      </div>

      {/* ─── MODULE 6: WEBSITE INQUIRIES & MARKETING OFFERS ─────────────── */}
      <div className="space-y-4">
        <div className="flex items-center justify-between">
          <h2 className="text-base font-bold text-theme flex items-center gap-2">
            <Globe size={18} className="text-purple-600" />
            <span>Website Inquiries &amp; Promotional Offers</span>
          </h2>
          <div className="flex items-center gap-3">
            <Link to="/website" className="text-xs font-semibold text-primary hover:underline">
              Website
            </Link>
            <Link to="/offers-promos" className="text-xs font-semibold text-primary hover:underline">
              Offers &amp; Promos
            </Link>
          </div>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
          {/* Website Inquiries Chart */}
          <div className="bg-surface rounded-2xl border border-theme p-5 shadow-xs">
            <div className="flex items-center justify-between mb-4">
              <div>
                <h3 className="font-bold text-sm text-theme flex items-center gap-2">
                  <MessageSquare size={16} className="text-blue-500" />
                  <span>Customer Website Inquiries</span>
                </h3>
                <p className="text-xs text-secondary mt-0.5">Inquiry tickets received through online restaurant portal</p>
              </div>
              <span className="px-2.5 py-1 rounded-lg bg-blue-500/10 text-blue-600 text-xs font-bold">
                {kpi.totalInquiries} Total
              </span>
            </div>

            <div className="h-[200px] w-full">
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={inquiryStatusBreakdown} margin={{ top: 10, right: 10, left: -20, bottom: 0 }}>
                  <CartesianGrid strokeDasharray="3 3" vertical={false} opacity={0.15} />
                  <XAxis dataKey="name" axisLine={false} tickLine={false} tick={{ fontSize: 11 }} />
                  <YAxis axisLine={false} tickLine={false} tick={{ fontSize: 11 }} />
                  <Tooltip content={<CustomChartTooltip suffix=" inquiries" />} />
                  <Bar dataKey="count" name="Inquiries" radius={[6, 6, 0, 0]} maxBarSize={32}>
                    {inquiryStatusBreakdown.map((entry, index) => (
                      <Cell key={`inq-cell-${index}`} fill={entry.color} />
                    ))}
                  </Bar>
                </BarChart>
              </ResponsiveContainer>
            </div>
          </div>

          {/* Promotional Offers Summary */}
          <div className="bg-surface rounded-2xl border border-theme p-5 shadow-xs flex flex-col justify-between">
            <div>
              <h3 className="font-bold text-sm text-theme flex items-center gap-2">
                <Tag size={16} className="text-purple-600" />
                <span>Promotional Campaigns Performance</span>
              </h3>
              <p className="text-xs text-secondary mt-0.5">Discount vouchers &amp; repeat diner promotional uptake</p>
            </div>

            <div className="grid grid-cols-2 gap-3 my-auto">
              <div className="p-3.5 rounded-xl border border-theme bg-surface-secondary/30">
                <span className="text-xs text-secondary">Active Offers:</span>
                <p className="text-xl font-bold text-theme mt-1">
                  {offersSummary.activeOffers} of {offersSummary.totalOffers}
                </p>
              </div>
              <div className="p-3.5 rounded-xl border border-theme bg-surface-secondary/30">
                <span className="text-xs text-secondary">Times Availed:</span>
                <p className="text-xl font-bold text-theme mt-1">
                  {offersSummary.totalTimesAvailed} times
                </p>
              </div>
              <div className="col-span-2 p-3.5 rounded-xl border border-theme bg-surface-secondary/30 flex items-center justify-between">
                <span className="text-xs text-secondary">Total Discounts Granted:</span>
                <span className="text-lg font-black text-emerald-600">
                  ₹{offersSummary.totalDiscountGiven.toLocaleString()}
                </span>
              </div>
            </div>

            <Link to="/offers-promos" className="pt-3 border-t border-theme/60 text-xs font-semibold text-primary hover:underline flex items-center justify-center gap-1">
              <span>Configure Offers &amp; Promos</span>
              <ChevronRight size={13} />
            </Link>
          </div>
        </div>
      </div>

      {/* ─── LIVE OPERATIONAL FEEDS: ACTIVE TABLES & RECENT ORDERS ──────── */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6 pt-2">
        {/* Table 1: Live Occupied Dining Tables */}
        <div className="bg-surface rounded-2xl border border-theme overflow-hidden shadow-xs flex flex-col">
          <div className="p-4 border-b border-theme flex items-center justify-between bg-surface-secondary/30">
            <div>
              <h3 className="font-bold text-sm text-theme flex items-center gap-2">
                <ChefHat size={16} className="text-primary" />
                <span>Live Seated Tables (Floor Status)</span>
              </h3>
              <p className="text-[11px] text-secondary">
                Diners currently seated with active running bills
              </p>
            </div>
            <Link to="/tables" className="text-xs font-semibold text-primary hover:underline flex items-center gap-0.5">
              <span>View Floor Map</span>
              <ChevronRight size={14} />
            </Link>
          </div>

          <div className="divide-y divide-theme/60 flex-1">
            {activeSessions.length === 0 ? (
              <div className="p-8 text-center text-secondary text-xs">
                No active dining sessions right now. All active tables are free!
              </div>
            ) : (
              activeSessions.map((s) => (
                <div
                  key={s._id}
                  className="p-3.5 flex items-center justify-between gap-3 hover:bg-surface-secondary/40 transition-colors"
                >
                  <div className="min-w-0">
                    <p className="font-bold text-xs text-theme truncate flex items-center gap-2">
                      <span className="px-2 py-0.5 rounded bg-primary/10 text-primary font-black text-[11px]">
                        {s.tableName}
                      </span>
                      <span>{s.customerName}</span>
                    </p>
                    <p className="text-[11px] text-secondary truncate mt-1">
                      {s.itemCount} item(s) ordered • Seated {s.elapsedMins} mins ago
                    </p>
                  </div>

                  <div className="text-right shrink-0">
                    <p className="font-bold text-xs text-theme">
                      ₹{s.totalAmount.toLocaleString()}
                    </p>
                    <span className="inline-block text-[10px] font-extrabold uppercase px-2 py-0.5 rounded-full mt-0.5 bg-blue-500/10 text-blue-600 border border-blue-500/20">
                      Dining Active
                    </span>
                  </div>
                </div>
              ))
            )}
          </div>
        </div>

        {/* Table 2: Recent Kitchen Order Tickets (KOT) */}
        <div className="bg-surface rounded-2xl border border-theme overflow-hidden shadow-xs flex flex-col">
          <div className="p-4 border-b border-theme flex items-center justify-between bg-surface-secondary/30">
            <div>
              <h3 className="font-bold text-sm text-theme flex items-center gap-2">
                <UtensilsCrossed size={16} className="text-emerald-600" />
                <span>Recent Kitchen Order Tickets</span>
              </h3>
              <p className="text-[11px] text-secondary">
                Latest order tickets placed through QR or staff
              </p>
            </div>
            <Link to="/orders" className="text-xs font-semibold text-primary hover:underline flex items-center gap-0.5">
              <span>View Orders</span>
              <ChevronRight size={14} />
            </Link>
          </div>

          <div className="divide-y divide-theme/60 flex-1">
            {recentOrders.length === 0 ? (
              <div className="p-8 text-center text-secondary text-xs">
                No orders recorded in database yet.
              </div>
            ) : (
              recentOrders.map((order) => (
                <div
                  key={order._id}
                  className="p-3.5 flex items-center justify-between gap-3 hover:bg-surface-secondary/40 transition-colors"
                >
                  <div className="min-w-0">
                    <p className="font-bold text-xs text-theme truncate flex items-center gap-2">
                      <span className="font-bold text-primary">{order.tableName}</span>
                      <span className="text-secondary">•</span>
                      <span className="truncate">{order.itemsPreview}</span>
                    </p>
                    <p className="text-[10px] text-secondary mt-0.5">
                      {formatDistanceToNow(new Date(order.createdAt), { addSuffix: true })}
                    </p>
                  </div>

                  <div className="text-right shrink-0">
                    <p className="font-bold text-xs text-theme">
                      ₹{order.total.toLocaleString()}
                    </p>
                    <span
                      className={`inline-block text-[10px] font-extrabold uppercase px-2 py-0.5 rounded-full mt-0.5 ${
                        order.status === "completed" || order.status === "served"
                          ? "bg-emerald-500/10 text-emerald-600 border border-emerald-500/20"
                          : order.status === "processing" || order.status === "cooking"
                          ? "bg-amber-500/10 text-amber-600 border border-amber-500/20"
                          : "bg-blue-500/10 text-blue-600 border border-blue-500/20"
                      }`}
                    >
                      {order.status}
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
