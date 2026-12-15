"use client";

import React, { useState, useEffect, useCallback } from "react";
import { useRouter } from "next/navigation";
import {
  SellerLoadingScreen,
  SellerSidebar,
  SellerTopBar,
  type SellerCompany as Company,
  type SellerPerson,
} from "../_components/SellerShell";
import { CompanyProfileSection } from "../_components/CompanyProfileSection";
import { WorkerProfileSection } from "../_components/WorkerProfileSection";

/**
 * Seller APIs are authenticated with the signed session token. Reads happen
 * only in the browser, so the token always comes from localStorage.
 */
function sellerAuthHeaders(): Record<string, string> {
  if (typeof window === "undefined") return {};
  try {
    const raw = window.localStorage.getItem("hodowo_seller_session");
    const token = raw ? (JSON.parse(raw) as { token?: string }).token : undefined;
    return token ? { Authorization: `Bearer ${token}` } : {};
  } catch {
    return {};
  }
}

function redirectIfUnauthorized(status: number): boolean {
  if (status !== 401) return false;
  if (typeof window !== "undefined") {
    window.localStorage.removeItem("hodowo_seller_session");
    window.location.assign("/seller");
  }
  return true;
}

type Product = {
  id: string;
  company_id: string;
  badge: string;
  badge_style?: string;
  sku: string;
  title: string;
  category: string;
  compatibility: string;
  compatibility_note: string;
  condition: string;
  price: number;
  price_note: string;
  stock: number;
  warehouse_note: string;
  sales: number;
  status: "Active" | "Paused" | "Low Stock" | "Out of Stock" | "Draft";
  image_url: string;
};

type KPIs = {
  total_listings: number;
  active_count: number;
  draft_count?: number;
  low_stock_count: number;
  out_of_stock_count: number;
  total_stock_units: number;
  total_units_sold?: number;
  monthly_sales: number;
  pending_orders_count?: number;
  order_count?: number;
  store_rating: number;
  review_count: number;
};

type OrderStatusKey = "pending" | "shipped" | "delivered" | "returned";

type Order = {
  id: string;
  appliance: string;
  part_needed: string;
  sku: string;
  product_id?: string;
  customer: string;
  customer_email?: string;
  destination?: string;
  items_count?: number;
  total: number;
  status: string;
  status_key?: OrderStatusKey;
  status_label?: string;
  fulfillment_channel?: "hodowo_direct" | "self_ship";
  fulfillment_label?: string;
  carrier?: string;
  carrier_key?: string;
  tracking_number?: string;
  tracking_url?: string;
  label_url?: string;
  weight_kg?: number;
  created_at: string;
  created_at_iso?: string;
  created_at_label?: string;
  shipped_at?: string;
  delivered_at?: string;
  returned_at?: string;
  expected_delivery?: string;
  return_reason?: string;
  notes?: string;
};

type OrderSummary = {
  total: number;
  orders_today: number;
  counts: {
    all: number;
    pending: number;
    shipped: number;
    delivered: number;
    returned: number;
  };
  values: {
    all: number;
    pending: number;
    shipped: number;
    delivered: number;
    returned: number;
  };
  gmv: number;
  pending_value: number;
  average_order_value: number;
  return_rate: number;
  fulfillment: { hodowo_direct: number; self_ship: number };
  carrier_counts: Record<string, number>;
};

type OrderStatusFilter = "all" | OrderStatusKey;
type OrderFulfillmentFilter = "all" | "hodowo_direct" | "self_ship";

type OverviewRange = "7d" | "30d" | "90d" | "12m";

type OverviewSeriesPoint = {
  label: string;
  revenue: number;
  orders: number;
};

type OverviewRecentOrder = Order & {
  created_at_label: string;
};

type OverviewLowStock = {
  id: string;
  title: string;
  sku: string;
  stock: number;
  status: string;
  price: number;
  image_url: string;
};

type OverviewDemand = {
  label: string;
  code: string;
  sku: string;
  count: number;
  share: number;
};

type OverviewData = {
  range: {
    key: OverviewRange;
    label: string;
    start: string;
    end: string;
  };
  kpis: {
    revenue: number;
    orders: number;
    fulfilled_orders: number;
    pending_orders: number;
    fulfillment_rate: number;
    average_order_value: number;
    revenue_delta_pct: number | null;
    orders_delta_pct: number | null;
    total_listings: number;
    active_count: number;
    draft_count: number;
    low_stock_count: number;
    out_of_stock_count: number;
    total_stock_units: number;
    store_rating: number;
    review_count: number;
  };
  series: OverviewSeriesPoint[];
  recent_orders: OverviewRecentOrder[];
  low_stock: OverviewLowStock[];
  diagnostic_demand: OverviewDemand[];
};

type NavView = "overview" | "inventory" | "orders" | "analytics" | "approvals" | "company-review" | "company-profile" | "worker-profile";

type AnalyticsRange = "7d" | "30d" | "90d" | "ytd";

type PendingApproval = {
  id: string;
  full_name: string;
  email: string;
  role: string;
  phone?: string;
  status: string;
};

type CompanyReviewContact = {
  full_name?: string;
  email?: string;
  role?: string;
  status?: string;
};

type CompanyReview = {
  id: string;
  legal_name: string;
  classification?: string;
  classification_label?: string;
  vat_id?: string;
  warehouse_location?: string;
  status?: string;
  domains?: string[];
  gleif_verification?: { found?: boolean | null; message?: string; query?: string };
  gleif_found?: boolean | null;
  lei?: string | null;
  gleif_name?: string | null;
  gleif_country?: string | null;
  vat_validation?: { valid?: boolean | null; name?: string; country_code?: string };
  review?: { status?: string; reason?: string; note?: string; requested_at?: string };
  created_at?: string;
  contacts?: CompanyReviewContact[];
};

type AnalyticsSeriesPoint = {
  label: string;
  revenue: number;
  orders: number;
  matched_orders: number;
  ai_matches: number;
  product_views: number;
};

type AnalyticsCategory = {
  name: string;
  revenue: number;
  share: number;
  growth_pct: number | null;
};

type AnalyticsSkuRow = {
  sku: string;
  title: string;
  stock: number;
  views: number;
  ai_matches: number;
  orders: number;
  matched_orders: number;
  units_sold: number;
  revenue: number;
};

type AnalyticsQuality = {
  return_rate: number;
  returned_orders: number;
  total_orders: number;
  fitment_accuracy: number;
  defect_free_dispatch: number;
  warranty_escalations: number;
};

type AnalyticsData = {
  range: {
    key: AnalyticsRange;
    label: string;
    start: string;
    end: string;
  };
  kpis: {
    gmv: number;
    previous_gmv: number;
    gmv_delta_pct: number | null;
    gmv_sparkline: number[];
    catalog_conversion: number;
    conversion_delta_pp: number | null;
    sold_skus: number;
    active_skus: number;
    viewed_skus: number;
    product_views: number;
    unique_sessions: number;
    conversion_sparkline: number[];
    average_order_value: number;
    aov_delta_amount: number | null;
    fulfilled_orders: number;
    aov_sparkline: number[];
    ai_matched_share: number;
    ai_matched_delta_pp: number | null;
    ai_matches: number;
    ai_diagnostics: number;
    ai_matched_orders: number;
    total_orders: number;
  };
  series: AnalyticsSeriesPoint[];
  categories: AnalyticsCategory[];
  fastest_growing: { name: string; growth_pct: number } | null;
  top_skus: AnalyticsSkuRow[];
  total_skus: number;
  total_views: number;
  total_ai_diagnostics: number;
  total_ai_matches: number;
  unique_sessions: number;
  quality: AnalyticsQuality;
};

const OVERVIEW_RANGE_OPTIONS: ReadonlyArray<{ value: OverviewRange; label: string }> = [
  { value: "7d", label: "Last 7 days" },
  { value: "30d", label: "Last 30 days" },
  { value: "90d", label: "Last 90 days" },
  { value: "12m", label: "Last 12 months" },
];

const ANALYTICS_RANGE_OPTIONS: ReadonlyArray<{
  value: AnalyticsRange;
  label: string;
}> = [
  { value: "7d", label: "Last 7 Days" },
  { value: "30d", label: "Last 30 Days" },
  { value: "90d", label: "Last 90 Days" },
  { value: "ytd", label: "Year to Date" },
];

const ANALYTICS_BAR_COLORS = [
  "bg-primary",
  "bg-primary-container",
  "bg-surface-tint",
  "bg-on-tertiary-container",
] as const;

const ANALYTICS_TEXT_COLORS = [
  "text-primary",
  "text-secondary",
  "text-on-surface-variant",
  "text-on-surface-variant",
] as const;

function formatCurrency(value: number): string {
  return `$${value.toLocaleString("en-US", {
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  })}`;
}

function formatCompactCurrency(value: number): string {
  if (value >= 1000) {
    return `$${(value / 1000).toLocaleString("en-US", {
      maximumFractionDigits: 1,
    })}k`;
  }
  return `$${value.toLocaleString("en-US", { maximumFractionDigits: 0 })}`;
}

function niceMax(value: number): number {
  if (value <= 0) return 1;
  if (value <= 10) return Math.ceil(value);
  const step = 10 ** Math.floor(Math.log10(value));
  return Math.ceil(value / step) * step;
}

function formatWholeCurrency(value: number): string {
  return `$${value.toLocaleString("en-US", {
    maximumFractionDigits: 0,
  })}`;
}

function formatNumber(value: number): string {
  return value.toLocaleString("en-US");
}

function formatPercent(value: number, digits = 1): string {
  return `${value.toFixed(digits)}%`;
}

function formatSignedPercent(value: number | null): string {
  if (value === null) return "No baseline";
  const sign = value > 0 ? "+" : "";
  return `${sign}${value.toFixed(1)}%`;
}

function formatSignedPoints(value: number | null): string {
  if (value === null) return "No baseline";
  const sign = value > 0 ? "+" : "";
  return `${sign}${value.toFixed(1)} pts`;
}

function formatSignedCurrency(value: number | null): string {
  if (value === null) return "No baseline";
  const sign = value > 0 ? "+" : value < 0 ? "-" : "";
  return `${sign}$${Math.abs(value).toFixed(2)}`;
}

function clampPercent(value: number): number {
  return Math.max(0, Math.min(100, value));
}

function deltaBadgeClass(value: number | null): string {
  if (value === null || value === 0)
    return "bg-surface-container text-on-surface-variant";
  if (value < 0) return "bg-error-container text-on-error-container";
  return "bg-secondary-container text-on-secondary-fixed";
}

function deltaIcon(value: number | null): string {
  if (value === null || value === 0) return "remove";
  return value < 0 ? "trending_down" : "trending_up";
}

function formatOrderStatus(status: string): string {
  return status
    .replace(/_/g, " ")
    .replace(/\b\w/g, (character) => character.toUpperCase());
}

function deltaLabel(value: number | null): string {
  if (value === null) return "No previous period data";
  const sign = value > 0 ? "+" : "";
  return `${sign}${value.toFixed(1)}% vs previous period`;
}

function orderStatusClass(status: string): string {
  const normalized = status.trim().toLowerCase();
  if (normalized.includes("dispatch") || normalized.includes("deliver") || normalized.includes("paid")) {
    return "bg-secondary-container text-primary";
  }
  if (normalized.includes("cancel") || normalized.includes("refund")) {
    return "bg-error-container text-on-error-container";
  }
  return "bg-tertiary-fixed text-on-tertiary-fixed";
}

const EMPTY_ORDER_SUMMARY: OrderSummary = {
  total: 0,
  orders_today: 0,
  counts: { all: 0, pending: 0, shipped: 0, delivered: 0, returned: 0 },
  values: { all: 0, pending: 0, shipped: 0, delivered: 0, returned: 0 },
  gmv: 0,
  pending_value: 0,
  average_order_value: 0,
  return_rate: 0,
  fulfillment: { hodowo_direct: 0, self_ship: 0 },
  carrier_counts: {},
};

function orderStatusPillClass(key?: string): string {
  switch (key) {
    case "shipped":
      return "bg-secondary-container text-primary";
    case "delivered":
      return "bg-emerald-50 text-emerald-700";
    case "returned":
      return "bg-error-container text-on-error-container";
    default:
      return "bg-tertiary-fixed text-on-tertiary-fixed";
  }
}

function orderStatusIcon(key?: string): string {
  switch (key) {
    case "shipped":
      return "local_shipping";
    case "delivered":
      return "check_circle";
    case "returned":
      return "assignment_return";
    default:
      return "schedule";
  }
}

function orderChannelClass(channel?: string): string {
  return channel === "self_ship"
    ? "bg-surface-container-high text-on-surface-variant"
    : "bg-primary-fixed text-on-primary-fixed";
}

function orderChannelIcon(channel?: string): string {
  return channel === "self_ship" ? "local_shipping" : "bolt";
}

function orderSearchValue(order: Order): string {
  return [
    order.id,
    order.customer,
    order.customer_email,
    order.part_needed,
    order.appliance,
    order.sku,
    order.destination,
    order.carrier,
    order.tracking_number,
    order.status,
  ]
    .filter(Boolean)
    .join(" ")
    .toLowerCase();
}

function RevenueOrdersChart({ series }: { series: OverviewSeriesPoint[] }) {
  if (
    series.length === 0 ||
    !series.some((point) => point.revenue > 0 || point.orders > 0)
  ) {
    return (
      <div className="h-64 flex items-center justify-center text-on-surface-variant font-body-md">
        No orders recorded for this period.
      </div>
    );
  }

  const width = 760;
  const height = 300;
  const padding = { top: 24, right: 24, bottom: 44, left: 64 };
  const plotWidth = width - padding.left - padding.right;
  const plotHeight = height - padding.top - padding.bottom;
  const maxRevenue = niceMax(Math.max(...series.map((point) => point.revenue), 1));
  const maxOrders = Math.max(...series.map((point) => point.orders), 1);
  const step = plotWidth / series.length;
  const barWidth = Math.min(step * 0.42, 38);
  const baseline = padding.top + plotHeight;

  const revenuePoints = series.map((point, index) => {
    const x = padding.left + step * index + step / 2;
    const y = baseline - (point.revenue / maxRevenue) * plotHeight;
    return { ...point, x, y };
  });

  const revenueLine = revenuePoints
    .map((point, index) => `${index === 0 ? "M" : "L"} ${point.x} ${point.y}`)
    .join(" ");
  const revenueArea = `${revenueLine} L ${
    revenuePoints[revenuePoints.length - 1].x
  } ${baseline} L ${revenuePoints[0].x} ${baseline} Z`;

  const gridLines = [0, 0.25, 0.5, 0.75, 1];

  return (
    <div className="w-full overflow-x-auto">
      <svg
        viewBox={`0 0 ${width} ${height}`}
        className="w-full min-w-[620px] h-auto"
        role="img"
        aria-label="Revenue and orders over the selected period"
      >
        <defs>
          <linearGradient id="overview-revenue-fill" x1="0" y1="0" x2="0" y2="1">
            <stop offset="0%" stopColor="#26008c" stopOpacity="0.22" />
            <stop offset="100%" stopColor="#26008c" stopOpacity="0.02" />
          </linearGradient>
        </defs>

        {gridLines.map((ratio) => {
          const y = baseline - ratio * plotHeight;
          const value = maxRevenue * ratio;
          return (
            <g key={ratio}>
              <line
                x1={padding.left}
                x2={width - padding.right}
                y1={y}
                y2={y}
                stroke="#d3e4fe"
                strokeWidth="1"
              />
              <text
                x={padding.left - 10}
                y={y + 4}
                textAnchor="end"
                fontSize="11"
                fill="#474555"
              >
                {formatCompactCurrency(value)}
              </text>
            </g>
          );
        })}

        {series.map((point, index) => {
          const center = padding.left + step * index + step / 2;
          const barHeight = (point.orders / maxOrders) * plotHeight;
          return (
            <g key={`${point.label}-${index}`}>
              <rect
                x={center - barWidth / 2}
                y={baseline - barHeight}
                width={barWidth}
                height={Math.max(barHeight, point.orders > 0 ? 2 : 0)}
                rx="5"
                fill="#dae2fd"
              >
                <title>{`${point.label}: ${point.orders} order${point.orders === 1 ? "" : "s"}`}</title>
              </rect>
              <text
                x={center}
                y={height - 16}
                textAnchor="middle"
                fontSize="11"
                fill="#474555"
              >
                {point.label}
              </text>
            </g>
          );
        })}

        <path d={revenueArea} fill="url(#overview-revenue-fill)" />
        <path
          d={revenueLine}
          fill="none"
          stroke="#26008c"
          strokeWidth="3"
          strokeLinecap="round"
          strokeLinejoin="round"
        />
        {revenuePoints.map((point, index) => (
          <circle
            key={`revenue-${index}`}
            cx={point.x}
            cy={point.y}
            r="4"
            fill="#ffffff"
            stroke="#26008c"
            strokeWidth="2.5"
          >
            <title>{`${point.label}: ${formatCurrency(point.revenue)}`}</title>
          </circle>
        ))}
      </svg>
    </div>
  );
}

function AnalyticsSparkline({
  values,
  color = "#26008c",
}: {
  values: number[];
  color?: string;
}) {
  if (values.length < 2) return null;

  const width = 64;
  const height = 24;
  const padding = 2;
  const max = Math.max(...values);
  const min = Math.min(...values);
  const span = max - min || 1;
  const points = values
    .map((value, index) => {
      const x = padding + (index / (values.length - 1)) * (width - padding * 2);
      const y =
        height - padding - ((value - min) / span) * (height - padding * 2);
      return `${x.toFixed(1)},${y.toFixed(1)}`;
    })
    .join(" ");

  return (
    <svg
      viewBox={`0 0 ${width} ${height}`}
      className="w-16 h-6 shrink-0"
      fill="none"
      aria-hidden="true"
    >
      <polyline
        points={points}
        stroke={color}
        strokeWidth="2"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
    </svg>
  );
}

function AnalyticsTrendChart({ series }: { series: AnalyticsSeriesPoint[] }) {
  if (
    series.length === 0 ||
    !series.some(
      (point) => point.revenue > 0 || point.ai_matches > 0 || point.matched_orders > 0
    )
  ) {
    return (
      <div className="h-64 flex items-center justify-center text-on-surface-variant font-body-md">
        No orders or telemetry recorded for this period.
      </div>
    );
  }

  const width = 760;
  const height = 300;
  const padding = { top: 24, right: 24, bottom: 44, left: 64 };
  const plotWidth = width - padding.left - padding.right;
  const plotHeight = height - padding.top - padding.bottom;
  const maxRevenue = niceMax(Math.max(...series.map((point) => point.revenue), 1));
  const maxMatches = Math.max(
    ...series.map((point) => point.ai_matches),
    1
  );
  const step = plotWidth / series.length;
  const barWidth = Math.min(step * 0.46, 34);
  const baseline = padding.top + plotHeight;
  const gridLines = [0, 0.25, 0.5, 0.75, 1];

  const matchPoints = series.map((point, index) => {
    const x = padding.left + step * index + step / 2;
    const y = baseline - (point.ai_matches / maxMatches) * plotHeight;
    return { ...point, x, y };
  });

  const matchLine = matchPoints
    .map((point, index) => `${index === 0 ? "M" : "L"} ${point.x} ${point.y}`)
    .join(" ");

  return (
    <div className="w-full overflow-x-auto">
      <svg
        viewBox={`0 0 ${width} ${height}`}
        className="w-full min-w-[620px] h-auto"
        role="img"
        aria-label="Revenue and AI matches over the selected period"
      >
        {gridLines.map((ratio) => {
          const y = baseline - ratio * plotHeight;
          return (
            <g key={ratio}>
              <line
                x1={padding.left}
                x2={width - padding.right}
                y1={y}
                y2={y}
                stroke="#d3e4fe"
                strokeWidth="1"
              />
              <text
                x={padding.left - 10}
                y={y + 4}
                textAnchor="end"
                fontSize="11"
                fill="#474555"
              >
                {formatCompactCurrency(maxRevenue * ratio)}
              </text>
            </g>
          );
        })}

        {series.map((point, index) => {
          const center = padding.left + step * index + step / 2;
          const barHeight = (point.revenue / maxRevenue) * plotHeight;
          return (
            <g key={`${point.label}-${index}`}>
              <rect
                x={center - barWidth / 2}
                y={baseline - barHeight}
                width={barWidth}
                height={Math.max(barHeight, point.revenue > 0 ? 2 : 0)}
                rx="5"
                fill="#c8bfff"
              >
                <title>{`${point.label}: ${formatCurrency(point.revenue)} revenue, ${point.ai_matches} AI match${point.ai_matches === 1 ? "" : "es"}, ${point.product_views} product views`}</title>
              </rect>
              <text
                x={center}
                y={height - 16}
                textAnchor="middle"
                fontSize="11"
                fill="#474555"
              >
                {point.label}
              </text>
            </g>
          );
        })}

        <path
          d={matchLine}
          fill="none"
          stroke="#ef9900"
          strokeWidth="2.5"
          strokeLinecap="round"
          strokeLinejoin="round"
        />
        {matchPoints.map((point, index) => (
          <circle
            key={`match-${index}`}
            cx={point.x}
            cy={point.y}
            r="3.5"
            fill="#ef9900"
          >
            <title>{`${point.label}: ${point.ai_matches} AI match${point.ai_matches === 1 ? "" : "es"}`}</title>
          </circle>
        ))}
      </svg>
    </div>
  );
}

export default function SellerDashboardPage() {
  const router = useRouter();

  // Session state
  const [seller, setSeller] = useState<SellerPerson | null>(null);
  const [company, setCompany] = useState<Company | null>(null);
  const [isReady, setIsReady] = useState(false);

  // Navigation state
  const [activeNav, setActiveNav] = useState<NavView>("overview");

  // Data state
  const [products, setProducts] = useState<Product[]>([]);
  const [kpis, setKpis] = useState<KPIs>({
    total_listings: 0,
    active_count: 0,
    draft_count: 0,
    low_stock_count: 0,
    out_of_stock_count: 0,
    total_stock_units: 0,
    total_units_sold: 0,
    monthly_sales: 0,
    pending_orders_count: 0,
    order_count: 0,
    store_rating: 0,
    review_count: 0,
  });
  const [categories, setCategories] = useState<string[]>([]);
  const [conditions, setConditions] = useState<string[]>([]);
  const [orders, setOrders] = useState<Order[]>([]);
  const [orderSummary, setOrderSummary] = useState<OrderSummary>(EMPTY_ORDER_SUMMARY);
  const [ordersLoading, setOrdersLoading] = useState(true);
  const [ordersError, setOrdersError] = useState("");
  const [orderStatusFilter, setOrderStatusFilter] = useState<OrderStatusFilter>("all");
  const [orderFulfillmentFilter, setOrderFulfillmentFilter] =
    useState<OrderFulfillmentFilter>("all");
  const [orderSearchQuery, setOrderSearchQuery] = useState("");
  const [orderPage, setOrderPage] = useState(1);
  const [ordersPerPage, setOrdersPerPage] = useState(8);
  const [selectedOrderIds, setSelectedOrderIds] = useState<string[]>([]);
  const [orderActionId, setOrderActionId] = useState<string | null>(null);
  const [isLoading, setIsLoading] = useState(true);

  // Overview analytics state
  const [overviewRange, setOverviewRange] = useState<OverviewRange>("30d");
  const [overview, setOverview] = useState<OverviewData | null>(null);
  const [overviewLoading, setOverviewLoading] = useState(true);
  const [overviewError, setOverviewError] = useState("");

  // Analytics & telemetry state
  const [analyticsRange, setAnalyticsRange] = useState<AnalyticsRange>("30d");
  const [analytics, setAnalytics] = useState<AnalyticsData | null>(null);
  const [analyticsLoading, setAnalyticsLoading] = useState(false);
  const [analyticsError, setAnalyticsError] = useState("");
  const [analyticsMenuOpen, setAnalyticsMenuOpen] = useState(false);

  // Team approvals (company administrators only)
  const [approvals, setApprovals] = useState<PendingApproval[]>([]);
  const [approvalsLoading, setApprovalsLoading] = useState(false);
  const [approvalsError, setApprovalsError] = useState("");
  const [inviteEmail, setInviteEmail] = useState("");
  const [inviteName, setInviteName] = useState("");
  const [inviteSubmitting, setInviteSubmitting] = useState(false);
  const [inviteMessage, setInviteMessage] = useState("");

  // Platform company reviews (platform administrators only)
  const [companyReviews, setCompanyReviews] = useState<CompanyReview[]>([]);
  const [companyReviewsLoading, setCompanyReviewsLoading] = useState(false);
  const [companyReviewsError, setCompanyReviewsError] = useState("");
  const [companyReviewBusyId, setCompanyReviewBusyId] = useState<string | null>(null);

  // Filter & search state
  const [searchQuery, setSearchQuery] = useState("");
  const [selectedCategory, setSelectedCategory] = useState("All Categories");
  const [selectedCondition, setSelectedCondition] = useState("All Conditions");
  const [sortBy, setSortBy] = useState<"recent" | "price-asc" | "price-desc" | "stock-asc">("recent");
  const [statusFilter, setStatusFilter] = useState<"All Items" | "Active" | "Draft" | "Low Stock" | "Out of Stock">("All Items");
  const [rowsPerPage, setRowsPerPage] = useState<number>(10);

  // Selection state
  const [selectedIds, setSelectedIds] = useState<string[]>([]);

  // Modals state
  const [deleteTarget, setDeleteTarget] = useState<Product | null>(null);
  const [productModalOpen, setProductModalOpen] = useState(false);
  const [editingProduct, setEditingProduct] = useState<Product | null>(null);

  // Add / Edit Product Form State
  const [formTitle, setFormTitle] = useState("");
  const [formSku, setFormSku] = useState("");
  const [formCategory, setFormCategory] = useState("Water Circulation & Drain Modules");
  const [formBadge, setFormBadge] = useState("OEM Replacement");
  const [formCompatibility, setFormCompatibility] = useState("");
  const [formCondition, setFormCondition] = useState("Brand New OEM");
  const [formPrice, setFormPrice] = useState("");
  const [formStock, setFormStock] = useState("");
  const [isSavingProduct, setIsSavingProduct] = useState(false);

  // Toast notification
  const [toast, setToast] = useState<{ message: string; icon: string } | null>(null);

  const showToast = useCallback((message: string, icon = "check_circle") => {
    setToast({ message, icon });
    setTimeout(() => {
      setToast(null);
    }, 3500);
  }, []);

  const handleSaveProfile = useCallback(async (data: {
    storeName: string;
    storeDescription: string;
    supportEmail: string;
    supportPhone: string;
    legalName: string;
    vatId: string;
    regNumber: string;
    warehouseLocation: string;
  }) => {
    if (!company) return;
    const updatedCompany: Company = {
      ...company,
      legal_name: data.legalName,
      display_hub: data.storeName,
      vat_id: data.vatId,
      phone: data.supportPhone,
      warehouse_location: data.warehouseLocation,
    };
    setCompany(updatedCompany);

    if (typeof window !== "undefined") {
      try {
        const raw = window.localStorage.getItem("hodowo_seller_session");
        if (raw) {
          const parsed = JSON.parse(raw);
          parsed.company = updatedCompany;
          window.localStorage.setItem("hodowo_seller_session", JSON.stringify(parsed));
        }
      } catch {
        // ignore
      }
    }

    try {
      await fetch(`/api/sellers/companies/${encodeURIComponent(company.id)}`, {
        method: "PATCH",
        headers: {
          "Content-Type": "application/json",
          ...sellerAuthHeaders(),
        },
        body: JSON.stringify({
          legal_name: data.legalName,
          display_hub: data.storeName,
          vat_id: data.vatId,
          phone: data.supportPhone,
          warehouse_location: data.warehouseLocation,
        }),
      });
    } catch {
      // ignore
    }
  }, [company]);

  const handleSaveWorker = useCallback(async (data: {
    fullName: string;
    email: string;
    phone: string;
    role: string;
    warehouse: string;
  }) => {
    if (!seller) return;
    const updatedSeller: SellerPerson = {
      ...seller,
      full_name: data.fullName,
      email: data.email,
      phone: data.phone,
      role: data.role,
    };
    setSeller(updatedSeller);

    if (typeof window !== "undefined") {
      try {
        const raw = window.localStorage.getItem("hodowo_seller_session");
        if (raw) {
          const parsed = JSON.parse(raw);
          parsed.seller = updatedSeller;
          window.localStorage.setItem("hodowo_seller_session", JSON.stringify(parsed));
        }
      } catch {
        // ignore
      }
    }

    try {
      await fetch(`/api/sellers/workers/${encodeURIComponent(seller.id)}`, {
        method: "PATCH",
        headers: {
          "Content-Type": "application/json",
          ...sellerAuthHeaders(),
        },
        body: JSON.stringify({
          full_name: data.fullName,
          email: data.email,
          phone: data.phone,
          role: data.role,
        }),
      });
    } catch {
      // ignore
    }
  }, [seller]);

  // Load session from localStorage
  useEffect(() => {
    const raw = localStorage.getItem("hodowo_seller_session");
    if (!raw) {
      router.replace("/seller");
      return;
    }
    try {
      const parsed = JSON.parse(raw);
      if (!parsed?.seller || !parsed?.company) {
        router.replace("/seller");
        return;
      }
      setSeller(parsed.seller);
      setCompany(parsed.company);
      setIsReady(true);

      const params = new URLSearchParams(window.location.search);
      const viewParam = params.get("view");
      if (
        viewParam === "overview" ||
        viewParam === "inventory" ||
        viewParam === "orders" ||
        viewParam === "analytics" ||
        viewParam === "approvals" ||
        viewParam === "company-review" ||
        viewParam === "company-profile" ||
        viewParam === "worker-profile" ||
        viewParam === "profile"
      ) {
        setActiveNav(viewParam === "profile" ? "company-profile" : viewParam);
      }
      const qParam = params.get("q");
      if (qParam) {
        setSearchQuery(qParam);
        setActiveNav("inventory");
      }
    } catch {
      router.replace("/seller");
    }
  }, [router]);

  // Fetch products & orders from backend
  const fetchProducts = useCallback(async (companyId: string) => {
    setIsLoading(true);
    try {
      const res = await fetch(`/api/sellers/products?company_id=${encodeURIComponent(companyId)}`, {
        cache: "no-store",
        headers: sellerAuthHeaders(),
      });
      if (res.ok) {
        const data = await res.json();
        setProducts(data.products || []);
        if (data.kpis) setKpis(data.kpis);
        if (data.categories) setCategories(data.categories);
        if (data.conditions) setConditions(data.conditions);
      } else if (redirectIfUnauthorized(res.status)) {
        return;
      }
    } catch {
      showToast("Could not reach backend inventory service.", "error");
    } finally {
      setIsLoading(false);
    }
  }, [showToast]);

  const fetchOrders = useCallback(async (companyId: string) => {
    setOrdersLoading(true);
    setOrdersError("");
    try {
      const res = await fetch(`/api/sellers/orders?company_id=${encodeURIComponent(companyId)}`, {
        cache: "no-store",
        headers: sellerAuthHeaders(),
      });
      if (res.ok) {
        const data = await res.json();
        setOrders(Array.isArray(data.orders) ? data.orders : []);
        if (data.summary) setOrderSummary(data.summary as OrderSummary);
      } else if (redirectIfUnauthorized(res.status)) {
        return;
      } else {
        setOrdersError("Could not load orders from the seller service.");
      }
    } catch {
      setOrdersError("Could not reach the order service.");
    } finally {
      setOrdersLoading(false);
    }
  }, []);

  const fetchOverview = useCallback(async (companyId: string, range: OverviewRange) => {
    setOverviewError("");
    try {
      const res = await fetch(
        `/api/sellers/overview?company_id=${encodeURIComponent(companyId)}&range=${range}`,
        { cache: "no-store", headers: sellerAuthHeaders() }
      );
      if (res.ok) {
        const data = (await res.json()) as OverviewData;
        setOverview(data);
      } else {
        if (redirectIfUnauthorized(res.status)) return;
        setOverview(null);
        setOverviewError("Could not load overview analytics.");
      }
    } catch {
      setOverview(null);
      setOverviewError("Could not reach the analytics service.");
    } finally {
      setOverviewLoading(false);
    }
  }, []);

  const fetchAnalytics = useCallback(
    async (companyId: string, range: AnalyticsRange) => {
      setAnalyticsLoading(true);
      setAnalyticsError("");
      try {
        const res = await fetch(
          `/api/sellers/analytics?company_id=${encodeURIComponent(companyId)}&range=${range}`,
          { cache: "no-store", headers: sellerAuthHeaders() }
        );
        if (!res.ok) {
          if (redirectIfUnauthorized(res.status)) return;
          throw new Error("Analytics request failed");
        }
        const data = (await res.json()) as AnalyticsData;
        setAnalytics(data);
      } catch {
        setAnalyticsError(
          "Could not load live analytics from the seller service."
        );
      } finally {
        setAnalyticsLoading(false);
      }
    },
    []
  );

  const fetchApprovals = useCallback(async () => {
    setApprovalsLoading(true);
    setApprovalsError("");
    try {
      const res = await fetch("/api/sellers/approvals", {
        cache: "no-store",
        headers: sellerAuthHeaders(),
      });
      if (!res.ok) throw new Error("Approvals request failed");
      const data = await res.json();
      setApprovals(Array.isArray(data.approvals) ? data.approvals : []);
    } catch {
      setApprovals([]);
      setApprovalsError("Could not load pending team members.");
    } finally {
      setApprovalsLoading(false);
    }
  }, []);

  const handleApproval = useCallback(
    async (sellerId: string, action: "approve" | "reject") => {
      try {
        const res = await fetch(`/api/sellers/approvals/${sellerId}/${action}`, {
          method: "POST",
          headers: sellerAuthHeaders(),
        });
        if (!res.ok) throw new Error("Approval request failed");
        setApprovals((prev) => prev.filter((row) => row.id !== sellerId));
        showToast(
          action === "approve" ? "Seller access approved." : "Seller request rejected.",
          action === "approve" ? "check_circle" : "block"
        );
      } catch {
        showToast("Could not update the seller request.", "error");
      }
    },
    [showToast]
  );

  const fetchCompanyReviews = useCallback(async () => {
    setCompanyReviewsLoading(true);
    setCompanyReviewsError("");
    try {
      const res = await fetch("/api/sellers/companies/pending-review", {
        cache: "no-store",
        headers: sellerAuthHeaders(),
      });
      if (res.status === 403) {
        throw new Error("Platform administrator access is required.");
      }
      if (!res.ok) throw new Error("Company review request failed");
      const data = await res.json();
      setCompanyReviews(Array.isArray(data.companies) ? data.companies : []);
    } catch (err) {
      setCompanyReviews([]);
      setCompanyReviewsError(
        err instanceof Error ? err.message : "Could not load companies awaiting review."
      );
    } finally {
      setCompanyReviewsLoading(false);
    }
  }, []);

  const handleCompanyReview = useCallback(
    async (companyId: string, action: "approve" | "reject") => {
      setCompanyReviewBusyId(companyId);
      try {
        const res = await fetch(
          `/api/sellers/companies/${encodeURIComponent(companyId)}/review/${action}`,
          {
            method: "POST",
            headers: { "Content-Type": "application/json", ...sellerAuthHeaders() },
            body: JSON.stringify({ note: "" }),
          }
        );
        const data = await res.json().catch(() => null);
        if (!res.ok) {
          const detail = data?.detail;
          throw new Error(
            typeof detail === "string" ? detail : "Could not update the company review."
          );
        }
        setCompanyReviews((prev) => prev.filter((row) => row.id !== companyId));
        showToast(
          action === "approve"
            ? "Company verified and sellers activated."
            : "Company registration rejected.",
          action === "approve" ? "verified" : "block"
        );
      } catch (err) {
        showToast(
          err instanceof Error ? err.message : "Could not update the company review.",
          "error"
        );
      } finally {
        setCompanyReviewBusyId(null);
      }
    },
    [showToast]
  );

  const handleInvite = useCallback(async (e: React.FormEvent) => {
      e.preventDefault();
      setInviteSubmitting(true);
      setInviteMessage("");
      try {
        const res = await fetch("/api/sellers/invitations", {
          method: "POST",
          headers: { "Content-Type": "application/json", ...sellerAuthHeaders() },
          body: JSON.stringify({ email: inviteEmail.trim(), full_name: inviteName.trim() }),
        });
        const data = await res.json();
        if (!res.ok) {
          const detail = data?.detail;
          throw new Error(
            typeof detail === "string" ? detail : "Could not send the invitation."
          );
        }
        setInviteMessage(
          data?.email_sent
            ? `Invitation sent to ${inviteEmail.trim()}.`
            : `Invitation recorded for ${inviteEmail.trim()}. The colleague can now register with that email.`
        );
        setInviteEmail("");
        setInviteName("");
      } catch (err) {
        setInviteMessage(err instanceof Error ? err.message : "Could not send the invitation.");
      } finally {
        setInviteSubmitting(false);
      }
    },
    [inviteEmail, inviteName]
  );

  useEffect(() => {
    if (isReady && company) {
      fetchProducts(company.id);
      fetchOrders(company.id);
      void fetchOverview(company.id, "30d");
    }
  }, [isReady, company, fetchProducts, fetchOrders, fetchOverview]);

  useEffect(() => {
    if (!isReady || activeNav !== "approvals" || !seller?.is_admin) return;
    void fetchApprovals();
  }, [isReady, activeNav, seller?.is_admin, fetchApprovals]);

  useEffect(() => {
    if (!isReady || activeNav !== "company-review" || !seller?.is_platform_admin) return;
    void fetchCompanyReviews();
  }, [isReady, activeNav, seller?.is_platform_admin, fetchCompanyReviews]);

  useEffect(() => {
    if (!isReady || !company || activeNav !== "analytics") return;
    const handle = window.setTimeout(() => {
      void fetchAnalytics(company.id, analyticsRange);
    }, 0);
    return () => window.clearTimeout(handle);
  }, [isReady, company, activeNav, analyticsRange, fetchAnalytics]);

  // Sign out
  const handleSignOut = () => {
    localStorage.removeItem("hodowo_seller_session");
    router.push("/seller");
  };

  // Filtered & sorted products
  const filteredProducts = products
    .filter((p) => {
      if (searchQuery.trim()) {
        const q = searchQuery.toLowerCase().trim();
        const matches =
          p.title.toLowerCase().includes(q) ||
          p.sku.toLowerCase().includes(q) ||
          p.compatibility.toLowerCase().includes(q) ||
          p.category.toLowerCase().includes(q);
        if (!matches) return false;
      }
      if (selectedCategory !== "All Categories" && p.category !== selectedCategory) {
        return false;
      }
      if (selectedCondition !== "All Conditions" && p.condition !== selectedCondition) {
        return false;
      }
      if (statusFilter === "Active" && p.status !== "Active") return false;
      if (statusFilter === "Draft" && p.status !== "Draft") return false;
      if (
        statusFilter === "Low Stock" &&
        (p.status === "Draft" || (p.status !== "Low Stock" && !(p.stock > 0 && p.stock <= 10)))
      )
        return false;
      if (
        statusFilter === "Out of Stock" &&
        (p.status === "Draft" || (p.stock > 0 && p.status !== "Out of Stock"))
      )
        return false;
      return true;
    })
    .sort((a, b) => {
      if (sortBy === "price-asc") return a.price - b.price;
      if (sortBy === "price-desc") return b.price - a.price;
      if (sortBy === "stock-asc") return a.stock - b.stock;
      return 0;
    });

  const visibleProducts = filteredProducts.slice(0, rowsPerPage);

  // Order filters, tabs and pagination are all derived from the backend response.
  const filteredOrders = orders.filter((order) => {
    if (orderStatusFilter !== "all" && (order.status_key || "pending") !== orderStatusFilter) {
      return false;
    }
    if (
      orderFulfillmentFilter !== "all" &&
      (order.fulfillment_channel || "hodowo_direct") !== orderFulfillmentFilter
    ) {
      return false;
    }
    const query = orderSearchQuery.trim().toLowerCase();
    if (query && !orderSearchValue(order).includes(query)) {
      return false;
    }
    return true;
  });

  const orderPageCount = Math.max(1, Math.ceil(filteredOrders.length / ordersPerPage));
  const currentOrderPage = Math.min(orderPage, orderPageCount);
  const visibleOrders = filteredOrders.slice(
    (currentOrderPage - 1) * ordersPerPage,
    currentOrderPage * ordersPerPage
  );
  const allVisibleOrdersSelected =
    visibleOrders.length > 0 &&
    visibleOrders.every((order) => selectedOrderIds.includes(order.id));
  const orderCounts = orderSummary.counts;
  const orderFiltersActive =
    orderStatusFilter !== "all" ||
    orderFulfillmentFilter !== "all" ||
    orderSearchQuery.trim().length > 0;

  const toggleOrderSelection = (orderId: string) => {
    setSelectedOrderIds((current) =>
      current.includes(orderId)
        ? current.filter((id) => id !== orderId)
        : [...current, orderId]
    );
  };

  const toggleSelectAllOrders = () => {
    if (allVisibleOrdersSelected) {
      const visibleIds = new Set(visibleOrders.map((order) => order.id));
      setSelectedOrderIds((current) => current.filter((id) => !visibleIds.has(id)));
      return;
    }
    setSelectedOrderIds((current) => [
      ...new Set([...current, ...visibleOrders.map((order) => order.id)]),
    ]);
  };

  const clearOrderFilters = () => {
    setOrderStatusFilter("all");
    setOrderFulfillmentFilter("all");
    setOrderSearchQuery("");
    setOrderPage(1);
    setSelectedOrderIds([]);
  };

  const selectOrderTab = (tab: OrderStatusFilter) => {
    setOrderStatusFilter(tab);
    setOrderPage(1);
    setSelectedOrderIds([]);
  };

  // Selection handlers
  const allVisibleSelected =
    visibleProducts.length > 0 && visibleProducts.every((p) => selectedIds.includes(p.id));

  const toggleSelectAll = (checked: boolean) => {
    if (checked) {
      setSelectedIds(visibleProducts.map((p) => p.id));
    } else {
      setSelectedIds([]);
    }
  };

  const toggleSelectOne = (id: string) => {
    setSelectedIds((prev) =>
      prev.includes(id) ? prev.filter((item) => item !== id) : [...prev, id]
    );
  };

  // Open Add / Edit Modal
  const openAddModal = () => {
    setEditingProduct(null);
    setFormTitle("");
    setFormSku("");
    setFormCategory(categories[0] || "Water Circulation & Drain Modules");
    setFormBadge("OEM Replacement");
    setFormCompatibility("");
    setFormCondition("Brand New OEM");
    setFormPrice("");
    setFormStock("");
    setProductModalOpen(true);
  };

  const openEditModal = (product: Product) => {
    if (product.status === "Draft") {
      router.push(`/seller/add-product?draftId=${encodeURIComponent(product.id)}`);
      return;
    }
    setEditingProduct(product);
    setFormTitle(product.title);
    setFormSku(product.sku);
    setFormCategory(product.category);
    setFormBadge(product.badge);
    setFormCompatibility(product.compatibility);
    setFormCondition(product.condition);
    setFormPrice(String(product.price));
    setFormStock(String(product.stock));
    setProductModalOpen(true);
  };

  // Save Add / Edit Product
  const handleSaveProduct = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!company) return;
    setIsSavingProduct(true);

    try {
      if (editingProduct) {
        const res = await fetch(`/api/sellers/products/${editingProduct.id}`, {
          method: "PATCH",
          headers: { "Content-Type": "application/json", ...sellerAuthHeaders() },
          body: JSON.stringify({
            company_id: company.id,
            title: formTitle.trim(),
            sku: formSku.trim(),
            category: formCategory.trim(),
            compatibility: formCompatibility.trim() || "Universal",
            condition: formCondition,
            price: parseFloat(formPrice),
            stock: parseInt(formStock, 10),
          }),
        });
        if (res.ok) {
          await fetchProducts(company.id);
          void fetchOverview(company.id, overviewRange);
          setProductModalOpen(false);
          showToast("Product updated in catalog.");
        } else {
          showToast("Failed to update product.", "error");
        }
      } else {
        const res = await fetch("/api/sellers/products", {
          method: "POST",
          headers: { "Content-Type": "application/json", ...sellerAuthHeaders() },
          body: JSON.stringify({
            company_id: company.id,
            title: formTitle.trim(),
            sku: formSku.trim(),
            category: formCategory.trim(),
            badge: formBadge,
            compatibility: formCompatibility.trim() || "Universal",
            condition: formCondition,
            price: parseFloat(formPrice),
            stock: parseInt(formStock, 10),
          }),
        });
        if (res.ok) {
          await fetchProducts(company.id);
          void fetchOverview(company.id, overviewRange);
          setProductModalOpen(false);
          setActiveNav("inventory");
          showToast("New product added to active catalog.");
        } else {
          showToast("Failed to add product.", "error");
        }
      }
    } catch {
      showToast("Backend connection error.", "error");
    } finally {
      setIsSavingProduct(false);
    }
  };

  // Toggle pause/activate single product
  const handleTogglePause = async (product: Product) => {
    if (!company) return;
    const nextStatus = product.status === "Paused" ? "Active" : "Paused";
    try {
      const res = await fetch(`/api/sellers/products/${product.id}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json", ...sellerAuthHeaders() },
        body: JSON.stringify({
          company_id: company.id,
          status: nextStatus,
        }),
      });
      if (res.ok) {
        await fetchProducts(company.id);
        void fetchOverview(company.id, overviewRange);
        showToast(
          nextStatus === "Paused"
            ? `Listing "${product.sku}" paused.`
            : `Listing "${product.sku}" reactivated.`
        );
      }
    } catch {
      showToast("Failed to update listing status.", "error");
    }
  };

  // Confirm delete single product
  const handleConfirmDelete = async () => {
    if (!deleteTarget || !company) return;
    try {
      const res = await fetch(
        `/api/sellers/products/${deleteTarget.id}?company_id=${encodeURIComponent(company.id)}`,
        { method: "DELETE", headers: sellerAuthHeaders() }
      );
      if (res.ok) {
        setSelectedIds((prev) => prev.filter((id) => id !== deleteTarget.id));
        await fetchProducts(company.id);
        void fetchOverview(company.id, overviewRange);
        showToast("Product successfully removed from active catalog.", "delete");
      }
    } catch {
      showToast("Failed to remove product.", "error");
    } finally {
      setDeleteTarget(null);
    }
  };

  // Batch delete
  const handleBatchDelete = async () => {
    if (!company || selectedIds.length === 0) return;
    try {
      const res = await fetch("/api/sellers/products/batch-delete", {
        method: "POST",
        headers: { "Content-Type": "application/json", ...sellerAuthHeaders() },
        body: JSON.stringify({
          company_id: company.id,
          product_ids: selectedIds,
        }),
      });
      if (res.ok) {
        const count = selectedIds.length;
        setSelectedIds([]);
        await fetchProducts(company.id);
        void fetchOverview(company.id, overviewRange);
        showToast(`Removed ${count} products from catalog.`, "delete");
      }
    } catch {
      showToast("Batch delete failed.", "error");
    }
  };

  // Batch pause
  const handleBatchPause = async () => {
    if (!company || selectedIds.length === 0) return;
    try {
      const res = await fetch("/api/sellers/products/batch-status", {
        method: "POST",
        headers: { "Content-Type": "application/json", ...sellerAuthHeaders() },
        body: JSON.stringify({
          company_id: company.id,
          product_ids: selectedIds,
          status: "Paused",
        }),
      });
      if (res.ok) {
        const count = selectedIds.length;
        setSelectedIds([]);
        await fetchProducts(company.id);
        void fetchOverview(company.id, overviewRange);
        showToast(`Paused ${count} selected listings.`);
      }
    } catch {
      showToast("Batch pause failed.", "error");
    }
  };

  // Export CSV
  const handleExportCsv = () => {
    const headers = ["SKU", "Title", "Category", "Compatibility", "Condition", "Price", "Stock", "Sales", "Status"];
    const rows = filteredProducts.map((p) => [
      `"${p.sku}"`,
      `"${p.title.replace(/"/g, '""')}"`,
      `"${p.category}"`,
      `"${p.compatibility}"`,
      `"${p.condition}"`,
      p.price.toFixed(2),
      p.stock,
      p.sales,
      `"${p.status}"`,
    ]);
    const csv = [headers.join(","), ...rows.map((r) => r.join(","))].join("\n");
    const blob = new Blob([csv], { type: "text/csv;charset=utf-8;" });
    const url = URL.createObjectURL(blob);
    const link = document.createElement("a");
    link.href = url;
    link.setAttribute("download", `${company?.id || "seller"}-inventory.csv`);
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    URL.revokeObjectURL(url);
    showToast("Exported inventory CSV.");
  };

  // Export the live overview report
  const handleExportOverviewCsv = () => {
    if (!overview) {
      showToast("Overview analytics are still loading.", "error");
      return;
    }

    const escape = (value: string | number) => `"${String(value).replace(/"/g, '""')}"`;
    const lines: string[] = [
      `Store Overview,${escape(company?.legal_name || "")}`,
      `Period,${escape(overview.range.label)}`,
      "",
      "Metric,Value",
      `Total Revenue,${overview.kpis.revenue.toFixed(2)}`,
      `Orders,${overview.kpis.orders}`,
      `Fulfillment Rate,${overview.kpis.fulfillment_rate.toFixed(1)}%`,
      `Fulfilled Orders,${overview.kpis.fulfilled_orders}`,
      `Pending Orders,${overview.kpis.pending_orders}`,
      `Average Order Value,${overview.kpis.average_order_value.toFixed(2)}`,
      `Store Rating,${overview.kpis.store_rating.toFixed(1)}`,
      `Reviews,${overview.kpis.review_count}`,
      "",
      "Period,Revenue,Orders",
      ...overview.series.map(
        (point) => `${escape(point.label)},${point.revenue.toFixed(2)},${point.orders}`
      ),
      "",
      "Order,Customer,Part,SKU,Total,Status,Date",
      ...overview.recent_orders.map((order) =>
        [
          escape(order.id),
          escape(order.customer),
          escape(order.part_needed),
          escape(order.sku),
          order.total.toFixed(2),
          escape(order.status),
          escape(order.created_at_label),
        ].join(",")
      ),
      "",
      "Low Stock Item,SKU,Stock,Status",
      ...overview.low_stock.map((item) =>
        [escape(item.title), escape(item.sku), item.stock, escape(item.status)].join(",")
      ),
      "",
      "Diagnostic Demand,Code,SKU,Orders,Share",
      ...overview.diagnostic_demand.map((item) =>
        [
          escape(item.label),
          escape(item.code || "No code"),
          escape(item.sku || "No SKU"),
          item.count,
          `${item.share.toFixed(1)}%`,
        ].join(",")
      ),
    ];

    const blob = new Blob([lines.join("\n")], { type: "text/csv;charset=utf-8;" });
    const url = URL.createObjectURL(blob);
    const link = document.createElement("a");
    link.href = url;
    link.setAttribute("download", `${company?.id || "seller"}-overview-${overview.range.key}.csv`);
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    URL.revokeObjectURL(url);
    showToast("Exported overview CSV.");
  };

  // Export the current order view (filters included) as a CSV file.
  const handleExportOrdersCsv = () => {
    if (filteredOrders.length === 0) {
      showToast("There are no orders in this view to export.", "error");
      return;
    }
    const escape = (value: string | number) =>
      `"${String(value).replace(/"/g, '""')}"`;
    const lines = [
      "Order,Customer,Email,Destination,Part,SKU,Quantity,Total,Status,Channel,Carrier,Tracking,Created,Expected delivery,Return reason",
      ...filteredOrders.map((order) =>
        [
          escape(order.id),
          escape(order.customer),
          escape(order.customer_email || ""),
          escape(order.destination || ""),
          escape(order.part_needed),
          escape(order.sku),
          order.items_count ?? 1,
          order.total.toFixed(2),
          escape(order.status_label || order.status),
          escape(order.fulfillment_label || "Howdowo Direct 24h"),
          escape(order.carrier || ""),
          escape(order.tracking_number || ""),
          escape(order.created_at_label || order.created_at),
          escape(order.expected_delivery || ""),
          escape(order.return_reason || ""),
        ].join(",")
      ),
    ];
    const blob = new Blob([lines.join("\n")], { type: "text/csv;charset=utf-8;" });
    const url = URL.createObjectURL(blob);
    const link = document.createElement("a");
    link.href = url;
    link.setAttribute(
      "download",
      `${company?.id || "seller"}-orders-${orderStatusFilter}.csv`
    );
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    URL.revokeObjectURL(url);
    showToast(`Exported ${filteredOrders.length} orders to CSV.`);
  };

  // Print 4x6 shipping labels for the selected orders (or a single row).
  const handlePrintLabels = (explicitIds?: string[]) => {
    const ids = explicitIds && explicitIds.length > 0 ? explicitIds : selectedOrderIds;
    const labelOrders = orders.filter((order) => ids.includes(order.id));
    if (labelOrders.length === 0) {
      showToast("Select at least one order to print its label.", "error");
      return;
    }
    const entities: Record<string, string> = {
      "&": "&amp;",
      "<": "&lt;",
      ">": "&gt;",
      '"': "&quot;",
      "'": "&#39;",
    };
    const escapeHtml = (value: unknown) =>
      String(value ?? "").replace(/[&<>"']/g, (character) => entities[character] ?? character);

    const labels = labelOrders
      .map((order) => {
        const barcode = (order.tracking_number || order.id)
          .split("")
          .map(
            (character) =>
              `<i style="width:${(character.charCodeAt(0) % 3) + 1}px"></i>`
          )
          .join("");
        return `
          <section class="label">
            <header>
              <div>
                <p class="brand">Howdowo</p>
                <p class="eyebrow">Seller Fulfillment</p>
              </div>
              <span class="channel">${escapeHtml(
                order.fulfillment_label || "Howdowo Direct 24h"
              )}</span>
            </header>
            <div class="block">
              <p class="eyebrow">Ship to</p>
              <p class="customer">${escapeHtml(order.customer)}</p>
              <p class="address">${escapeHtml(order.destination || "Address on file")}</p>
              ${order.customer_email ? `<p class="muted">${escapeHtml(order.customer_email)}</p>` : ""}
            </div>
            <div class="split">
              <div>
                <p class="eyebrow">Order</p>
                <p class="order-id">${escapeHtml(order.id)}</p>
                <p class="muted">${escapeHtml(order.created_at_label || order.created_at)}</p>
              </div>
              <div class="right">
                <p class="eyebrow">Weight</p>
                <p class="order-id">${(order.weight_kg ?? 0).toFixed(2)} kg</p>
                <p class="muted">${order.items_count ?? 1} item(s)</p>
              </div>
            </div>
            <div class="block">
              <p class="eyebrow">Contents</p>
              <p class="customer">${escapeHtml(order.part_needed)}</p>
              <p class="muted">${escapeHtml(order.sku || "No SKU")} · Qty ${order.items_count ?? 1}</p>
            </div>
            <div class="block">
              <p class="eyebrow">Carrier</p>
              <p class="customer">${escapeHtml(order.carrier || "Carrier pending")}</p>
              <p class="muted">${escapeHtml(order.tracking_number || "Tracking assigned at dispatch")}</p>
            </div>
            <div class="barcode">${barcode}</div>
            <p class="tracking">${escapeHtml(order.tracking_number || order.id)}</p>
            <footer>
              Return to ${escapeHtml(company?.legal_name || "Howdowo")} · ${escapeHtml(
                company?.warehouse_location || "Warehouse Central"
              )}
            </footer>
          </section>`;
      })
      .join("");

    const printWindow = window.open("", "_blank", "width=900,height=1000");
    if (!printWindow) {
      showToast("Allow pop-ups in your browser to print labels.", "error");
      return;
    }
    printWindow.document.write(`<!doctype html>
      <html>
        <head>
          <meta charset="utf-8" />
          <title>Howdowo labels</title>
          <style>
            * { box-sizing: border-box; }
            @page { size: 4in 6in; margin: 0; }
            body { margin: 0; color: #0b1c30; font-family: Inter, Arial, sans-serif; }
            .label { width: 4in; height: 6in; padding: 4mm; border: 1px solid #c9c4d8;
              display: flex; flex-direction: column; gap: 3mm; page-break-after: always;
              overflow: hidden; }
            .label:last-child { page-break-after: auto; }
            header { display: flex; align-items: flex-start; justify-content: space-between;
              border-bottom: 2px solid #26008c; padding-bottom: 3mm; }
            .brand { margin: 0; font-size: 20px; font-weight: 800; color: #26008c;
              letter-spacing: -0.03em; }
            .eyebrow { margin: 0; font-size: 8px; font-weight: 700; letter-spacing: 0.12em;
              text-transform: uppercase; color: #565e74; }
            .channel { border: 1px solid #c9c4d8; border-radius: 999px; padding: 1mm 2.5mm;
              font-size: 8px; font-weight: 700; text-transform: uppercase; }
            .block { display: flex; flex-direction: column; gap: 1mm; }
            .customer { margin: 0; font-size: 14px; font-weight: 700; }
            .address { margin: 0; font-size: 11px; line-height: 1.35; }
            .muted { margin: 0; font-size: 9px; color: #474555; }
            .split { display: flex; justify-content: space-between; gap: 4mm; }
            .right { text-align: right; }
            .order-id { margin: 0; font-family: "Courier New", monospace; font-size: 13px;
              font-weight: 700; }
            .barcode { display: flex; align-items: stretch; gap: 1px; height: 15mm;
              padding: 2mm 0; border-top: 1px dashed #c9c4d8; border-bottom: 1px dashed #c9c4d8; }
            .barcode i { display: block; background: #0b1c30; }
            .tracking { margin: 0; text-align: center; font-family: "Courier New", monospace;
              font-size: 10px; letter-spacing: 0.08em; }
            footer { margin-top: auto; font-size: 7px; color: #474555; line-height: 1.35; }
          </style>
        </head>
        <body>${labels}</body>
      </html>`);
    printWindow.document.close();
    printWindow.focus();
    printWindow.setTimeout(() => printWindow.print(), 300);
    showToast(
      `Prepared ${labelOrders.length} shipping label${labelOrders.length === 1 ? "" : "s"}.`,
      "print"
    );
  };

  // Advance an order through the fulfilment pipeline.
  const handleOrderStatusUpdate = async (orderId: string, status: string) => {
    if (!company) return;
    setOrderActionId(orderId);
    try {
      const res = await fetch(
        `/api/sellers/orders/${encodeURIComponent(orderId)}?company_id=${encodeURIComponent(company.id)}`,
        {
          method: "PATCH",
          headers: { "Content-Type": "application/json", ...sellerAuthHeaders() },
          body: JSON.stringify({ status }),
        }
      );
      if (!res.ok) {
        if (redirectIfUnauthorized(res.status)) return;
        throw new Error("Order update failed");
      }
      await fetchOrders(company.id);
      void fetchOverview(company.id, overviewRange);
      if (activeNav === "analytics") {
        void fetchAnalytics(company.id, analyticsRange);
      }
      showToast(`Order ${orderId} marked as ${status}.`);
    } catch {
      showToast("Could not update the order status.", "error");
    } finally {
      setOrderActionId(null);
    }
  };

  // Download the live analytics view as a PDF via the browser print dialog
  const handleDownloadReport = () => {
    showToast(
      'Opening the print dialog. Choose "Save as PDF" to download the report.',
      "picture_as_pdf"
    );
    window.setTimeout(() => window.print(), 60);
  };

  if (!isReady || !seller || !company) {
    return <SellerLoadingScreen message="Loading Seller Central..." />;
  }

  return (
    <div className="bg-surface font-body-md text-on-surface min-h-screen">
      <SellerSidebar
        company={company}
        seller={seller}
        activeView={activeNav}
        onSelectView={(view) => {
          if (view === "add-product") {
            router.push("/seller/add-product");
            return;
          }
          setActiveNav(view);
        }}
        onSignOut={handleSignOut}
      />

      {/* Main Content Wrapper */}
      <div className="pl-64">
        <SellerTopBar
          seller={seller}
          searchValue={activeNav === "orders" ? orderSearchQuery : searchQuery}
          onSearchChange={(value) => {
            if (activeNav === "orders") {
              setOrderSearchQuery(value);
              setOrderPage(1);
              return;
            }
            setSearchQuery(value);
            if (activeNav !== "inventory") setActiveNav("inventory");
          }}
          onNotificationsClick={() => showToast("All telemetry feeds & warehouse nodes online.")}
          onQuickActionClick={() => setActiveNav("overview")}
          onProfileClick={() => setActiveNav("worker-profile")}
          avatarClassName="bg-primary-container text-on-primary"
        />

        {/* Main Workspace */}
        <main className="w-full pt-24 bg-surface min-h-screen px-8 pb-8">
          {activeNav === "company-profile" && (
            <CompanyProfileSection
              company={company}
              seller={seller}
              onSaveProfile={handleSaveProfile}
              showToast={showToast}
            />
          )}

          {activeNav === "worker-profile" && (
            <WorkerProfileSection
              company={company}
              seller={seller}
              onSaveWorker={handleSaveWorker}
              showToast={showToast}
            />
          )}

          {activeNav === "inventory" && (
            <div className="flex flex-col w-full">
              {/* Page Header & Action Bar */}
              <div className="flex flex-col lg:flex-row lg:items-center lg:justify-between gap-4 mb-8">
                <div className="flex flex-col">
                  <h1 className="font-headline-lg text-headline-lg text-on-surface tracking-tight">
                    Product Inventory &amp; Catalog
                  </h1>
                  <p className="font-body-md text-body-md text-on-surface-variant mt-1">
                    Manage your active OEM parts, brand-new appliances, stock levels, and store listings.
                  </p>
                </div>

                {/* Top Action Buttons */}
                <div className="flex items-center gap-2.5 flex-wrap">
                  <button
                    type="button"
                    onClick={handleExportCsv}
                    className="inline-flex items-center gap-2 px-3.5 py-2.5 rounded-lg bg-surface-container-lowest text-on-surface hover:bg-surface-container-high transition-colors shadow-sm font-label-lg text-label-lg"
                  >
                    <span className="material-symbols-outlined text-lg text-secondary">download</span>
                    Export CSV
                  </button>
                  <button
                    type="button"
                    onClick={() => toggleSelectAll(!allVisibleSelected)}
                    className="inline-flex items-center gap-2 px-3.5 py-2.5 rounded-lg bg-surface-container-lowest text-on-surface hover:bg-surface-container-high transition-colors shadow-sm font-label-lg text-label-lg"
                  >
                    <span className="material-symbols-outlined text-lg text-secondary">edit_note</span>
                    Bulk Edit
                  </button>
                  <button
                    type="button"
                    onClick={() => router.push("/seller/add-product")}
                    className="inline-flex items-center gap-2 px-4 py-2.5 rounded-lg bg-primary text-on-primary hover:bg-primary-container transition-all shadow-md hover:shadow-lg font-label-lg text-label-lg"
                  >
                    <span className="material-symbols-outlined text-lg">add_circle</span>
                    Add New Product
                  </button>
                </div>
              </div>

              {/* KPI Summary Cards (4 across) */}
              <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-5 mb-8">
                {/* KPI 1 */}
                <div className="p-5 rounded-xl bg-surface-container-lowest shadow-sm flex flex-col justify-between hover:shadow-md transition-shadow">
                  <div className="flex items-start justify-between">
                    <div className="flex flex-col">
                      <span className="font-label-md text-label-md text-on-surface-variant uppercase tracking-wider">
                        Total Active Listings
                      </span>
                      <span className="font-display-lg text-display-lg text-on-surface mt-1 tracking-tight">
                        {kpis.total_listings}
                      </span>
                    </div>
                    <div className="w-11 h-11 rounded-xl bg-secondary-container flex items-center justify-center text-primary">
                      <span className="material-symbols-outlined text-2xl">inventory_2</span>
                    </div>
                  </div>
                  <div className="flex items-center gap-2 mt-4 pt-3 bg-surface-container-low/50 -mx-5 -mb-5 px-5 py-2.5 rounded-b-xl">
                    <span className="material-symbols-outlined text-primary text-base">trending_up</span>
                    <span className="font-label-sm text-label-sm text-primary">
                      {kpis.active_count} active listings
                    </span>
                    <span className="text-on-surface-variant text-label-sm ml-auto font-body-sm">Live Sync</span>
                  </div>
                </div>

                {/* KPI 2 */}
                <div className="p-5 rounded-xl bg-surface-container-lowest shadow-sm flex flex-col justify-between hover:shadow-md transition-shadow">
                  <div className="flex items-start justify-between">
                    <div className="flex flex-col">
                      <span className="font-label-md text-label-md text-on-surface-variant uppercase tracking-wider">
                        Total Units in Stock
                      </span>
                      <span className="font-display-lg text-display-lg text-on-surface mt-1 tracking-tight">
                        {kpis.total_stock_units.toLocaleString()}
                      </span>
                    </div>
                    <div className="w-11 h-11 rounded-xl bg-surface-container-high flex items-center justify-center text-on-surface">
                      <span className="material-symbols-outlined text-2xl">precision_manufacturing</span>
                    </div>
                  </div>
                  <div className="flex items-center gap-2 mt-4 pt-3 bg-surface-container-low/50 -mx-5 -mb-5 px-5 py-2.5 rounded-b-xl">
                    <span className="material-symbols-outlined text-on-tertiary-container text-base">warning</span>
                    <span className="font-label-sm text-label-sm text-on-tertiary-container">
                      {kpis.low_stock_count} {kpis.low_stock_count === 1 ? "item" : "items"} below threshold
                    </span>
                    <span className="text-on-surface-variant text-label-sm ml-auto font-body-sm">Restock ready</span>
                  </div>
                </div>

                {/* KPI 3 */}
                <div className="p-5 rounded-xl bg-surface-container-lowest shadow-sm flex flex-col justify-between hover:shadow-md transition-shadow">
                  <div className="flex items-start justify-between">
                    <div className="flex flex-col">
                      <span className="font-label-md text-label-md text-on-surface-variant uppercase tracking-wider">
                        Order Sales Volume
                      </span>
                      <span className="font-display-lg text-display-lg text-on-surface mt-1 tracking-tight">
                        ${kpis.monthly_sales.toLocaleString(undefined, { minimumFractionDigits: 2, maximumFractionDigits: 2 })}
                      </span>
                    </div>
                    <div className="w-11 h-11 rounded-xl bg-primary-fixed flex items-center justify-center text-primary">
                      <span className="material-symbols-outlined text-2xl">payments</span>
                    </div>
                  </div>
                  <div className="flex items-center gap-2 mt-4 pt-3 bg-surface-container-low/50 -mx-5 -mb-5 px-5 py-2.5 rounded-b-xl">
                    <span className="material-symbols-outlined text-primary text-base">shopping_bag</span>
                    <span className="font-label-sm text-label-sm text-primary">
                      {kpis.order_count ?? orders.length} {(kpis.order_count ?? orders.length) === 1 ? "order" : "orders"} ({kpis.pending_orders_count ?? 0} pending)
                    </span>
                    <span className="text-on-surface-variant text-label-sm ml-auto font-body-sm">
                      {company.legal_name.split(" ")[0]} Store
                    </span>
                  </div>
                </div>

                {/* KPI 4 */}
                <div className="p-5 rounded-xl bg-surface-container-lowest shadow-sm flex flex-col justify-between hover:shadow-md transition-shadow">
                  <div className="flex items-start justify-between">
                    <div className="flex flex-col">
                      <span className="font-label-md text-label-md text-on-surface-variant uppercase tracking-wider">
                        Store Quality &amp; Rating
                      </span>
                      <div className="flex items-baseline gap-1.5 mt-1">
                        <span className="font-display-lg text-display-lg text-on-surface tracking-tight">
                          {kpis.review_count > 0 ? kpis.store_rating.toFixed(1) : "—"}
                        </span>
                        {kpis.review_count > 0 && (
                          <span className="text-on-tertiary-container font-title-lg">★</span>
                        )}
                      </div>
                    </div>
                    <div className="w-11 h-11 rounded-xl bg-tertiary-fixed flex items-center justify-center text-tertiary">
                      <span className="material-symbols-outlined text-2xl">verified_user</span>
                    </div>
                  </div>
                  <div className="flex items-center gap-2 mt-4 pt-3 bg-surface-container-low/50 -mx-5 -mb-5 px-5 py-2.5 rounded-b-xl">
                    <span className="material-symbols-outlined text-secondary text-base">reviews</span>
                    <span className="font-label-sm text-label-sm text-on-surface-variant">
                      {kpis.review_count > 0
                        ? `${kpis.review_count.toLocaleString()} verified buyer ${kpis.review_count === 1 ? "review" : "reviews"}`
                        : "No buyer reviews yet"}
                    </span>
                    <span className="font-label-sm text-label-sm text-primary ml-auto font-semibold">
                      Tier {company.partner_tier}
                    </span>
                  </div>
                </div>
              </div>

              {/* Search, Filter & Quick Action Bar */}
              <div className="p-4 rounded-xl bg-surface-container-lowest shadow-sm mb-6 flex flex-col gap-4">
                <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4">
                  {/* Search SKU Input */}
                  <div className="relative flex-1 min-w-[280px]">
                    <span className="material-symbols-outlined absolute left-3.5 top-3 text-secondary text-xl">
                      search
                    </span>
                    <input
                      className="w-full pl-11 pr-10 py-2.5 bg-surface-container-low rounded-lg font-body-md text-body-md text-on-surface placeholder:text-on-surface-variant focus:outline-none focus:ring-2 focus:ring-primary transition-all"
                      id="product-search-input"
                      placeholder="Search SKU, product title, or appliance model compatibility..."
                      type="text"
                      value={searchQuery}
                      onChange={(e) => setSearchQuery(e.target.value)}
                    />
                    {searchQuery && (
                      <button
                        type="button"
                        onClick={() => setSearchQuery("")}
                        className="absolute right-3 top-2.5 text-secondary hover:text-on-surface"
                      >
                        <span className="material-symbols-outlined text-lg">close</span>
                      </button>
                    )}
                  </div>

                  {/* Quick Dropdowns & Sorters */}
                  <div className="flex items-center gap-2.5 flex-wrap">
                    <select
                      value={selectedCategory}
                      onChange={(e) => setSelectedCategory(e.target.value)}
                      className="px-3 py-2 bg-surface-container-low text-on-surface rounded-lg font-label-md text-label-md hover:bg-surface-container-high transition-colors focus:outline-none cursor-pointer"
                    >
                      <option value="All Categories">All Categories</option>
                      {categories.map((cat) => (
                        <option key={cat} value={cat}>
                          {cat}
                        </option>
                      ))}
                    </select>

                    <select
                      value={selectedCondition}
                      onChange={(e) => setSelectedCondition(e.target.value)}
                      className="px-3 py-2 bg-surface-container-low text-on-surface rounded-lg font-label-md text-label-md hover:bg-surface-container-high transition-colors focus:outline-none cursor-pointer"
                    >
                      <option value="All Conditions">All Conditions</option>
                      {conditions.map((cond) => (
                        <option key={cond} value={cond}>
                          {cond}
                        </option>
                      ))}
                    </select>

                    <select
                      value={sortBy}
                      onChange={(e) =>
                        setSortBy(e.target.value as "recent" | "price-asc" | "price-desc" | "stock-asc")
                      }
                      className="px-3 py-2 bg-surface-container-low text-on-surface rounded-lg font-label-md text-label-md hover:bg-surface-container-high transition-colors focus:outline-none cursor-pointer"
                    >
                      <option value="recent">Sort: Recently Added</option>
                      <option value="price-asc">Price: Low to High</option>
                      <option value="price-desc">Price: High to Low</option>
                      <option value="stock-asc">Stock: Low to High</option>
                    </select>
                  </div>
                </div>

                {/* Segmented Status Badges / Pills */}
                <div className="flex items-center gap-2 pt-2 overflow-x-auto pb-1">
                  <button
                    type="button"
                    onClick={() => setStatusFilter("All Items")}
                    className={`px-3.5 py-1.5 rounded-full font-label-sm text-label-sm flex items-center gap-1.5 whitespace-nowrap transition-colors ${
                      statusFilter === "All Items"
                        ? "bg-primary text-on-primary shadow-sm"
                        : "bg-surface-container text-on-surface hover:bg-surface-container-high"
                    }`}
                  >
                    <span>All Items</span>
                    <span className="px-1.5 rounded-full bg-on-primary/20 text-[10px]">
                      {kpis.total_listings}
                    </span>
                  </button>
                  <button
                    type="button"
                    onClick={() => setStatusFilter("Active")}
                    className={`px-3.5 py-1.5 rounded-full font-label-sm text-label-sm flex items-center gap-1.5 whitespace-nowrap transition-colors ${
                      statusFilter === "Active"
                        ? "bg-primary text-on-primary shadow-sm"
                        : "bg-surface-container text-on-surface hover:bg-surface-container-high"
                    }`}
                  >
                    <span className="w-2 h-2 rounded-full bg-primary" />
                    <span>Active</span>
                    <span className="text-[11px] font-normal">({kpis.active_count})</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => setStatusFilter("Draft")}
                    className={`px-3.5 py-1.5 rounded-full font-label-sm text-label-sm flex items-center gap-1.5 whitespace-nowrap transition-colors ${
                      statusFilter === "Draft"
                        ? "bg-primary text-on-primary shadow-sm"
                        : "bg-surface-container text-on-surface hover:bg-surface-container-high"
                    }`}
                  >
                    <span className="w-2 h-2 rounded-full bg-secondary" />
                    <span>Drafts</span>
                    <span className="text-[11px] font-normal">({kpis.draft_count ?? 0})</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => setStatusFilter("Low Stock")}
                    className={`px-3.5 py-1.5 rounded-full font-label-sm text-label-sm flex items-center gap-1.5 whitespace-nowrap transition-colors ${
                      statusFilter === "Low Stock"
                        ? "bg-primary text-on-primary shadow-sm"
                        : "bg-surface-container text-on-surface hover:bg-surface-container-high"
                    }`}
                  >
                    <span className="w-2 h-2 rounded-full bg-tertiary-fixed-dim" />
                    <span>Low Stock</span>
                    <span className="px-1.5 rounded-full bg-tertiary-fixed text-tertiary text-[10px] font-bold">
                      {kpis.low_stock_count}
                    </span>
                  </button>
                  <button
                    type="button"
                    onClick={() => setStatusFilter("Out of Stock")}
                    className={`px-3.5 py-1.5 rounded-full font-label-sm text-label-sm flex items-center gap-1.5 whitespace-nowrap transition-colors ${
                      statusFilter === "Out of Stock"
                        ? "bg-primary text-on-primary shadow-sm"
                        : "bg-surface-container text-on-surface hover:bg-surface-container-high"
                    }`}
                  >
                    <span className="w-2 h-2 rounded-full bg-error" />
                    <span>Out of Stock</span>
                    <span className="text-[11px] font-normal">({kpis.out_of_stock_count})</span>
                  </button>
                  <div className="ml-auto text-on-surface-variant text-label-sm font-label-sm hidden sm:flex items-center gap-2">
                    <span className="material-symbols-outlined text-sm">schedule</span>
                    <span>Live Backend Sync</span>
                  </div>
                </div>
              </div>

              {/* Interactive Products Table Container */}
              <div className="rounded-xl bg-surface-container-lowest shadow-sm overflow-hidden flex flex-col">
                {/* Selected Items Banner */}
                {selectedIds.length > 0 && (
                  <div className="px-6 py-3 bg-secondary-container text-on-secondary-fixed flex items-center justify-between">
                    <div className="flex items-center gap-3">
                      <span className="material-symbols-outlined text-primary text-xl">check_box</span>
                      <span className="font-label-md text-label-md">
                        {selectedIds.length} {selectedIds.length === 1 ? "item" : "items"} selected
                      </span>
                    </div>
                    <div className="flex items-center gap-2">
                      <button
                        type="button"
                        onClick={handleBatchPause}
                        className="px-3 py-1 bg-surface-container-lowest text-on-surface rounded-lg font-label-sm text-label-sm hover:bg-surface-container shadow-xs"
                      >
                        Pause All
                      </button>
                      <button
                        type="button"
                        onClick={handleBatchDelete}
                        className="px-3 py-1 bg-error text-on-error rounded-lg font-label-sm text-label-sm hover:opacity-95 shadow-xs flex items-center gap-1"
                      >
                        <span className="material-symbols-outlined text-sm">delete</span>
                        Delete Selected
                      </button>
                    </div>
                  </div>
                )}

                {/* Table Responsive Wrapper */}
                <div className="overflow-x-auto">
                  <table className="w-full text-left border-collapse">
                    <thead>
                      <tr className="bg-surface-container-low text-on-surface-variant font-label-sm text-label-sm uppercase tracking-wider">
                        <th className="py-3.5 px-4 w-12 text-center">
                          <input
                            className="w-4 h-4 rounded text-primary accent-primary cursor-pointer"
                            type="checkbox"
                            checked={allVisibleSelected}
                            onChange={(e) => toggleSelectAll(e.target.checked)}
                          />
                        </th>
                        <th className="py-3.5 px-4 min-w-[280px]">Product / Part Details</th>
                        <th className="py-3.5 px-4 min-w-[180px]">Appliance Compatibility</th>
                        <th className="py-3.5 px-4">Condition</th>
                        <th className="py-3.5 px-4">Unit Price</th>
                        <th className="py-3.5 px-4 min-w-[130px]">Stock Level</th>
                        <th className="py-3.5 px-4 text-center">Sales</th>
                        <th className="py-3.5 px-4 text-right pr-6">Quick Actions</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y-0 text-on-surface font-body-sm text-body-sm">
                      {!isLoading &&
                        visibleProducts.map((product, idx) => {
                          const isDraft = product.status === "Draft";
                          const isLowStock = !isDraft && product.stock > 0 && product.stock <= 10;
                          const isOutOfStock = !isDraft && product.stock <= 0;
                          const isPaused = product.status === "Paused";
                          return (
                            <tr
                              key={product.id}
                              className={`hover:bg-surface-container-low/60 transition-colors group ${
                                isLowStock
                                  ? "bg-tertiary-fixed/10"
                                  : idx % 2 === 1
                                  ? "bg-surface-container-low/20"
                                  : ""
                              }`}
                            >
                              <td className="py-4 px-4 text-center">
                                <input
                                  className="w-4 h-4 rounded text-primary accent-primary cursor-pointer"
                                  type="checkbox"
                                  checked={selectedIds.includes(product.id)}
                                  onChange={() => toggleSelectOne(product.id)}
                                />
                              </td>
                              <td className="py-4 px-4">
                                <div className="flex items-center gap-3.5">
                                  <div className="w-14 h-14 rounded-lg bg-surface-container-high overflow-hidden shrink-0 shadow-xs flex items-center justify-center">
                                    <img
                                      alt={product.title}
                                      className="w-full h-full object-cover"
                                      src={product.image_url}
                                    />
                                  </div>
                                  <div className="flex flex-col min-w-0">
                                    <div className="flex items-center gap-2">
                                      <span
                                        className={`px-2 py-0.5 rounded text-[11px] font-label-sm ${
                                          product.badge_style === "primary"
                                            ? "bg-primary-fixed text-on-primary-fixed"
                                            : product.badge_style === "tertiary"
                                            ? "bg-tertiary-fixed text-on-tertiary-fixed"
                                            : "bg-secondary-container text-on-secondary-container"
                                        }`}
                                      >
                                        {product.badge}
                                      </span>
                                      <span className="text-label-sm text-secondary font-mono">
                                        {product.sku}
                                      </span>
                                      {isPaused && (
                                        <span className="px-1.5 py-0.5 rounded bg-surface-container-high text-secondary text-[10px] font-bold">
                                          PAUSED
                                        </span>
                                      )}
                                    </div>
                                    <span className="font-title-md text-title-md text-on-surface truncate group-hover:text-primary transition-colors mt-0.5">
                                      {product.title}
                                    </span>
                                    <span className="text-on-surface-variant text-[11px]">
                                      Category: {product.category}
                                    </span>
                                  </div>
                                </div>
                              </td>
                              <td className="py-4 px-4">
                                <div className="flex flex-col">
                                  <span className="font-label-md text-label-md text-on-surface">
                                    {product.compatibility}
                                  </span>
                                  <span className="text-on-surface-variant text-label-sm">
                                    {product.compatibility_note}
                                  </span>
                                </div>
                              </td>
                              <td className="py-4 px-4">
                                <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-md bg-secondary-container text-on-secondary-fixed font-label-sm text-label-sm">
                                  <span className="material-symbols-outlined text-xs">verified</span>
                                  {product.condition}
                                </span>
                              </td>
                              <td className="py-4 px-4">
                                <div className="flex flex-col">
                                  <span className="font-title-md text-title-md text-on-surface font-semibold">
                                    ${product.price.toFixed(2)}
                                  </span>
                                  <span className="text-[11px] text-on-surface-variant">
                                    {product.price_note}
                                  </span>
                                </div>
                              </td>
                              <td className="py-4 px-4">
                                <div className="flex items-center gap-2">
                                  <span
                                    className={`w-2.5 h-2.5 rounded-full shrink-0 ${
                                      isDraft
                                        ? "bg-secondary"
                                        : isOutOfStock
                                        ? "bg-error"
                                        : isLowStock
                                        ? "bg-on-tertiary-container animate-pulse"
                                        : "bg-primary"
                                    }`}
                                  />
                                  <div className="flex flex-col">
                                    <span
                                      className={`font-label-md text-label-md ${
                                        isDraft
                                          ? "text-secondary font-semibold"
                                          : isOutOfStock
                                          ? "text-error font-semibold"
                                          : isLowStock
                                          ? "text-on-tertiary-container font-semibold"
                                          : "text-on-surface"
                                      }`}
                                    >
                                      {isDraft
                                        ? "Draft (Step 1)"
                                        : isLowStock
                                        ? `${product.stock} left (Low)`
                                        : `${product.stock} in stock`}
                                    </span>
                                    <span className="text-[10px] text-on-surface-variant">
                                      {product.warehouse_note}
                                    </span>
                                  </div>
                                </div>
                              </td>
                              <td className="py-4 px-4 text-center">
                                <span className="font-label-md text-label-md text-on-surface">
                                  {product.sales} sold
                                </span>
                              </td>
                              <td className="py-4 px-4 text-right pr-6">
                                <div className="flex items-center justify-end gap-1">
                                  <button
                                    type="button"
                                    onClick={() => openEditModal(product)}
                                    className="p-2 rounded-lg text-secondary hover:text-on-surface hover:bg-surface-container transition-colors"
                                    title="Edit Product"
                                  >
                                    <span className="material-symbols-outlined text-lg">edit</span>
                                  </button>
                                  <button
                                    type="button"
                                    onClick={() => handleTogglePause(product)}
                                    className="p-2 rounded-lg text-secondary hover:text-on-surface hover:bg-surface-container transition-colors"
                                    title={isPaused ? "Resume Listing" : "Pause Listing"}
                                  >
                                    <span className="material-symbols-outlined text-lg">
                                      {isPaused ? "play_circle" : "pause_circle"}
                                    </span>
                                  </button>
                                  <button
                                    type="button"
                                    onClick={() => setDeleteTarget(product)}
                                    className="p-2 rounded-lg text-error hover:bg-error-container hover:text-on-error-container transition-colors"
                                    title="Remove Product"
                                  >
                                    <span className="material-symbols-outlined text-lg">delete</span>
                                  </button>
                                </div>
                              </td>
                            </tr>
                          );
                        })}
                    </tbody>
                  </table>
                </div>

                {/* Empty Filter Notice */}
                {!isLoading && visibleProducts.length === 0 && (
                  <div className="py-16 flex flex-col items-center justify-center text-center px-4">
                    <div className="w-16 h-16 rounded-full bg-surface-container flex items-center justify-center text-on-surface-variant mb-3">
                      <span className="material-symbols-outlined text-3xl">search_off</span>
                    </div>
                    <p className="font-headline-md text-headline-md text-on-surface">
                      No products match your search
                    </p>
                    <p className="font-body-md text-body-md text-on-surface-variant max-w-sm mt-1">
                      Try modifying your query or reset the applied filters to see all catalog parts.
                    </p>
                    <button
                      type="button"
                      onClick={() => {
                        setSearchQuery("");
                        setSelectedCategory("All Categories");
                        setSelectedCondition("All Conditions");
                        setStatusFilter("All Items");
                      }}
                      className="mt-4 px-4 py-2 rounded-lg bg-surface-container-high text-on-surface font-label-lg text-label-lg hover:bg-surface-container transition-colors"
                    >
                      Reset Search Filters
                    </button>
                  </div>
                )}

                {/* Table Footer */}
                <div className="px-6 py-4 bg-surface-container-low flex flex-col sm:flex-row items-center justify-between gap-4">
                  <div className="flex items-center gap-3">
                    <span className="font-body-sm text-body-sm text-on-surface-variant">
                      Showing <span className="font-semibold text-on-surface">{visibleProducts.length > 0 ? 1 : 0}</span> to{" "}
                      <span className="font-semibold text-on-surface">{visibleProducts.length}</span> of{" "}
                      <span className="font-semibold text-on-surface">{filteredProducts.length}</span> products
                    </span>
                    <div className="h-4 w-px bg-outline-variant hidden sm:block" />
                    <div className="flex items-center gap-2">
                      <span className="font-body-sm text-body-sm text-on-surface-variant">Rows:</span>
                      <select
                        value={rowsPerPage}
                        onChange={(e) => setRowsPerPage(Number(e.target.value))}
                        className="bg-surface-container-lowest text-on-surface font-label-sm text-label-sm rounded px-2 py-1 focus:outline-none focus:ring-1 focus:ring-primary cursor-pointer"
                      >
                        <option value={5}>5</option>
                        <option value={10}>10</option>
                        <option value={25}>25</option>
                        <option value={50}>50</option>
                      </select>
                    </div>
                  </div>
                </div>
              </div>
            </div>
          )}

          {/* OVERVIEW VIEW */}
          {activeNav === "overview" && (
            <div className="flex flex-col gap-6">
              <div className="flex flex-col xl:flex-row xl:items-end xl:justify-between gap-4">
                <div>
                  <p className="font-label-md text-label-md text-secondary uppercase tracking-wider">
                    Seller Overview
                  </p>
                  <h1 className="font-headline-lg text-headline-lg text-on-surface tracking-tight mt-1">
                    Store Performance
                  </h1>
                  <p className="font-body-md text-body-md text-on-surface-variant mt-1">
                    {company.legal_name} · {company.warehouse_location} · Live data from the seller
                    service
                  </p>
                </div>
                <div className="flex items-center gap-2.5 flex-wrap">
                  <label className="inline-flex items-center gap-2 px-3.5 py-2.5 rounded-lg bg-surface-container-lowest text-on-surface shadow-sm font-label-lg text-label-lg">
                    <span className="material-symbols-outlined text-lg text-secondary">
                      calendar_month
                    </span>
                    <span className="sr-only">Reporting period</span>
                    <select
                      value={overviewRange}
                      onChange={(event) => {
                        const nextRange = event.target.value as OverviewRange;
                        setOverviewRange(nextRange);
                        setOverviewLoading(true);
                        void fetchOverview(company.id, nextRange);
                      }}
                      className="bg-transparent focus:outline-none cursor-pointer"
                    >
                      {OVERVIEW_RANGE_OPTIONS.map((option) => (
                        <option key={option.value} value={option.value}>
                          {option.label}
                        </option>
                      ))}
                    </select>
                  </label>
                  <button
                    type="button"
                    onClick={handleExportOverviewCsv}
                    className="inline-flex items-center gap-2 px-4 py-2.5 rounded-lg bg-primary text-on-primary hover:bg-primary-container transition-all shadow-md hover:shadow-lg font-label-lg text-label-lg"
                  >
                    <span className="material-symbols-outlined text-lg">download</span>
                    Export
                  </button>
                  {overviewLoading && overview && (
                    <span className="material-symbols-outlined animate-spin text-secondary">
                      progress_activity
                    </span>
                  )}
                </div>
              </div>

              {overviewLoading && !overview ? (
                <div className="flex flex-col gap-6">
                  <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-5">
                    {Array.from({ length: 4 }).map((_, index) => (
                      <div
                        key={index}
                        className="h-36 rounded-xl bg-surface-container-lowest shadow-sm animate-pulse"
                      />
                    ))}
                  </div>
                  <div className="grid grid-cols-1 xl:grid-cols-3 gap-6">
                    <div className="xl:col-span-2 h-80 rounded-xl bg-surface-container-lowest shadow-sm animate-pulse" />
                    <div className="h-80 rounded-xl bg-surface-container-lowest shadow-sm animate-pulse" />
                  </div>
                </div>
              ) : overviewError && !overview ? (
                <div className="p-8 rounded-xl bg-surface-container-lowest shadow-sm flex flex-col items-center text-center gap-3">
                  <div className="w-12 h-12 rounded-xl bg-error-container text-error flex items-center justify-center">
                    <span className="material-symbols-outlined text-2xl">cloud_off</span>
                  </div>
                  <h2 className="font-title-lg text-title-lg text-on-surface">
                    Overview analytics unavailable
                  </h2>
                  <p className="font-body-md text-on-surface-variant max-w-md">{overviewError}</p>
                  <button
                    type="button"
                    onClick={() => {
                      setOverviewLoading(true);
                      void fetchOverview(company.id, overviewRange);
                    }}
                    className="mt-2 px-4 py-2.5 rounded-lg bg-primary text-on-primary font-label-lg text-label-lg hover:bg-primary-container transition-colors"
                  >
                    Retry
                  </button>
                </div>
              ) : overview ? (
                <>
                  <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-5">
                    <div className="p-5 rounded-xl bg-surface-container-lowest shadow-sm flex flex-col justify-between hover:shadow-md transition-shadow">
                      <div className="flex items-start justify-between">
                        <div className="flex flex-col">
                          <span className="font-label-md text-label-md text-on-surface-variant uppercase tracking-wider">
                            Total Revenue
                          </span>
                          <span className="font-display-lg text-display-lg text-on-surface mt-1 tracking-tight">
                            {formatCurrency(overview.kpis.revenue)}
                          </span>
                        </div>
                        <div className="w-11 h-11 rounded-xl bg-primary-fixed flex items-center justify-center text-primary">
                          <span className="material-symbols-outlined text-2xl">payments</span>
                        </div>
                      </div>
                      <div className="flex items-center gap-2 mt-4 pt-3 bg-surface-container-low/50 -mx-5 -mb-5 px-5 py-2.5 rounded-b-xl">
                        <span
                          className={`material-symbols-outlined text-base ${
                            overview.kpis.revenue_delta_pct === null
                              ? "text-secondary"
                              : overview.kpis.revenue_delta_pct >= 0
                                ? "text-primary"
                                : "text-error"
                          }`}
                        >
                          {overview.kpis.revenue_delta_pct === null
                            ? "remove"
                            : overview.kpis.revenue_delta_pct >= 0
                              ? "trending_up"
                              : "trending_down"}
                        </span>
                        <span className="font-label-sm text-label-sm text-on-surface-variant">
                          {deltaLabel(overview.kpis.revenue_delta_pct)}
                        </span>
                        <span className="text-on-surface-variant text-label-sm ml-auto font-body-sm">
                          Avg. {formatCurrency(overview.kpis.average_order_value)}
                        </span>
                      </div>
                    </div>

                    <div className="p-5 rounded-xl bg-surface-container-lowest shadow-sm flex flex-col justify-between hover:shadow-md transition-shadow">
                      <div className="flex items-start justify-between">
                        <div className="flex flex-col">
                          <span className="font-label-md text-label-md text-on-surface-variant uppercase tracking-wider">
                            Orders
                          </span>
                          <span className="font-display-lg text-display-lg text-on-surface mt-1 tracking-tight">
                            {overview.kpis.orders.toLocaleString()}
                          </span>
                        </div>
                        <div className="w-11 h-11 rounded-xl bg-secondary-container flex items-center justify-center text-primary">
                          <span className="material-symbols-outlined text-2xl">receipt_long</span>
                        </div>
                      </div>
                      <div className="flex items-center gap-2 mt-4 pt-3 bg-surface-container-low/50 -mx-5 -mb-5 px-5 py-2.5 rounded-b-xl">
                        <span className="material-symbols-outlined text-on-tertiary-container text-base">
                          pending_actions
                        </span>
                        <span className="font-label-sm text-label-sm text-on-tertiary-container">
                          {overview.kpis.pending_orders} pending dispatch
                        </span>
                        <span className="text-on-surface-variant text-label-sm ml-auto font-body-sm">
                          {deltaLabel(overview.kpis.orders_delta_pct)}
                        </span>
                      </div>
                    </div>

                    <div className="p-5 rounded-xl bg-surface-container-lowest shadow-sm flex flex-col justify-between hover:shadow-md transition-shadow">
                      <div className="flex items-start justify-between">
                        <div className="flex flex-col">
                          <span className="font-label-md text-label-md text-on-surface-variant uppercase tracking-wider">
                            Fulfillment Rate
                          </span>
                          <span className="font-display-lg text-display-lg text-on-surface mt-1 tracking-tight">
                            {overview.kpis.fulfillment_rate.toFixed(1)}%
                          </span>
                        </div>
                        <div className="w-11 h-11 rounded-xl bg-surface-container-high flex items-center justify-center text-on-surface">
                          <span className="material-symbols-outlined text-2xl">local_shipping</span>
                        </div>
                      </div>
                      <div className="mt-4 pt-3 bg-surface-container-low/50 -mx-5 -mb-5 px-5 py-2.5 rounded-b-xl">
                        <div className="h-1.5 rounded-full bg-surface-container-high overflow-hidden">
                          <div
                            className="h-full rounded-full bg-primary transition-all"
                            style={{ width: `${Math.min(overview.kpis.fulfillment_rate, 100)}%` }}
                          />
                        </div>
                        <p className="font-label-sm text-label-sm text-on-surface-variant mt-2">
                          {overview.kpis.fulfilled_orders} of {overview.kpis.orders} orders fulfilled
                        </p>
                      </div>
                    </div>

                    <div className="p-5 rounded-xl bg-surface-container-lowest shadow-sm flex flex-col justify-between hover:shadow-md transition-shadow">
                      <div className="flex items-start justify-between">
                        <div className="flex flex-col">
                          <span className="font-label-md text-label-md text-on-surface-variant uppercase tracking-wider">
                            Store Rating
                          </span>
                          <div className="flex items-baseline gap-1.5 mt-1">
                            <span className="font-display-lg text-display-lg text-on-surface tracking-tight">
                              {overview.kpis.review_count > 0
                                ? overview.kpis.store_rating.toFixed(1)
                                : "—"}
                            </span>
                            {overview.kpis.review_count > 0 && (
                              <span className="text-on-tertiary-container font-title-lg">★</span>
                            )}
                          </div>
                        </div>
                        <div className="w-11 h-11 rounded-xl bg-tertiary-fixed flex items-center justify-center text-tertiary">
                          <span className="material-symbols-outlined text-2xl">verified_user</span>
                        </div>
                      </div>
                      <div className="flex items-center gap-2 mt-4 pt-3 bg-surface-container-low/50 -mx-5 -mb-5 px-5 py-2.5 rounded-b-xl">
                        <span className="material-symbols-outlined text-secondary text-base">
                          reviews
                        </span>
                        <span className="font-label-sm text-label-sm text-on-surface-variant">
                          {overview.kpis.review_count > 0
                            ? `${overview.kpis.review_count.toLocaleString()} verified ${
                                overview.kpis.review_count === 1 ? "review" : "reviews"
                              }`
                            : "No buyer reviews yet"}
                        </span>
                        <span className="font-label-sm text-label-sm text-primary ml-auto font-semibold">
                          Tier {company.partner_tier}
                        </span>
                      </div>
                    </div>
                  </div>

                  <div className="grid grid-cols-1 xl:grid-cols-3 gap-6">
                    <div className="xl:col-span-2 p-6 rounded-xl bg-surface-container-lowest shadow-sm">
                      <div className="flex flex-col sm:flex-row sm:items-start sm:justify-between gap-3 mb-4">
                        <div>
                          <h2 className="font-title-lg text-title-lg text-on-surface">
                            Revenue &amp; Orders
                          </h2>
                          <p className="font-body-sm text-body-sm text-on-surface-variant mt-1">
                            Live order volume and revenue for {overview.range.label.toLowerCase()}
                          </p>
                        </div>
                        <div className="flex items-center gap-4 font-label-sm text-label-sm text-on-surface-variant">
                          <span className="inline-flex items-center gap-1.5">
                            <span className="w-2.5 h-2.5 rounded-full bg-primary" />
                            Revenue
                          </span>
                          <span className="inline-flex items-center gap-1.5">
                            <span className="w-2.5 h-2.5 rounded-full bg-secondary-fixed-dim" />
                            Orders
                          </span>
                        </div>
                      </div>
                      <RevenueOrdersChart series={overview.series} />
                    </div>

                    <div className="p-6 rounded-xl bg-surface-container-lowest shadow-sm flex flex-col">
                      <div className="flex items-start justify-between gap-3">
                        <div>
                          <h2 className="font-title-lg text-title-lg text-on-surface">
                            AI Diagnostic Demand
                          </h2>
                          <p className="font-body-sm text-body-sm text-on-surface-variant mt-1">
                            Parts requested in real repair orders
                          </p>
                        </div>
                        <div className="w-10 h-10 rounded-xl bg-primary-fixed flex items-center justify-center text-primary shrink-0">
                          <span className="material-symbols-outlined">auto_awesome</span>
                        </div>
                      </div>

                      {overview.diagnostic_demand.length === 0 ? (
                        <div className="flex-1 flex flex-col items-center justify-center text-center py-10">
                          <span className="material-symbols-outlined text-3xl text-secondary">
                            insights
                          </span>
                          <p className="font-body-md text-on-surface-variant mt-3 max-w-[220px]">
                            No diagnostic demand recorded for this period yet.
                          </p>
                        </div>
                      ) : (
                        <div className="flex flex-col gap-4 mt-5">
                          {overview.diagnostic_demand.map((item) => (
                            <div key={`${item.sku}-${item.label}`} className="flex flex-col gap-1.5">
                              <div className="flex items-start justify-between gap-2">
                                <div className="min-w-0">
                                  <p className="font-label-md text-label-md text-on-surface truncate">
                                    {item.label}
                                  </p>
                                  <p className="font-body-sm text-body-sm text-on-surface-variant">
                                    {item.code ? `Error code ${item.code}` : item.sku || "No SKU linked"}
                                  </p>
                                </div>
                                <div className="text-right shrink-0">
                                  <p className="font-label-md text-label-md text-on-surface">
                                    {item.share.toFixed(1)}%
                                  </p>
                                  <p className="font-body-sm text-body-sm text-on-surface-variant">
                                    {item.count} {item.count === 1 ? "order" : "orders"}
                                  </p>
                                </div>
                              </div>
                              <div className="h-1.5 rounded-full bg-surface-container-high overflow-hidden">
                                <div
                                  className="h-full rounded-full bg-primary"
                                  style={{ width: `${Math.min(item.share, 100)}%` }}
                                />
                              </div>
                            </div>
                          ))}
                        </div>
                      )}

                      <div className="mt-auto pt-5">
                        <button
                          type="button"
                          onClick={() => setActiveNav("analytics")}
                          className="w-full inline-flex items-center justify-center gap-2 px-3.5 py-2.5 rounded-lg bg-surface-container-low text-on-surface hover:bg-surface-container-high transition-colors font-label-lg text-label-lg"
                        >
                          View catalog analytics
                          <span className="material-symbols-outlined text-lg">arrow_forward</span>
                        </button>
                      </div>
                    </div>
                  </div>

                  <div className="grid grid-cols-1 xl:grid-cols-3 gap-6">
                    <div className="xl:col-span-2 rounded-xl bg-surface-container-lowest shadow-sm overflow-hidden">
                      <div className="flex items-center justify-between gap-3 px-6 pt-6 pb-4">
                        <div>
                          <h2 className="font-title-lg text-title-lg text-on-surface">Recent Orders</h2>
                          <p className="font-body-sm text-body-sm text-on-surface-variant mt-1">
                            Latest orders matched to your catalog
                          </p>
                        </div>
                        <button
                          type="button"
                          onClick={() => setActiveNav("orders")}
                          className="inline-flex items-center gap-1.5 font-label-lg text-label-lg text-primary hover:text-primary-container"
                        >
                          View all
                          <span className="material-symbols-outlined text-lg">arrow_forward</span>
                        </button>
                      </div>
                      {overview.recent_orders.length === 0 ? (
                        <div className="px-6 pb-8 pt-2 text-center text-on-surface-variant font-body-md">
                          No orders recorded in this period.
                        </div>
                      ) : (
                        <div className="overflow-x-auto">
                          <table className="w-full min-w-[720px] text-left border-collapse">
                            <thead>
                              <tr className="bg-surface-container-low text-on-surface-variant font-label-sm uppercase">
                                <th className="py-3 px-6">Order</th>
                                <th className="py-3 px-4">Customer</th>
                                <th className="py-3 px-4">Part</th>
                                <th className="py-3 px-4 text-right">Total</th>
                                <th className="py-3 px-4">Status</th>
                                <th className="py-3 px-6 text-right">Date</th>
                              </tr>
                            </thead>
                            <tbody className="divide-y divide-surface-container font-body-sm">
                              {overview.recent_orders.map((order) => (
                                <tr key={order.id} className="hover:bg-surface-container-low/50">
                                  <td className="py-3.5 px-6 font-mono font-bold text-on-surface">
                                    {order.id}
                                  </td>
                                  <td className="py-3.5 px-4 text-on-surface-variant">
                                    {order.customer}
                                  </td>
                                  <td className="py-3.5 px-4">
                                    <div className="font-semibold text-on-surface">
                                      {order.part_needed}
                                    </div>
                                    <div className="text-on-surface-variant text-xs">
                                      {order.sku || order.appliance}
                                    </div>
                                  </td>
                                  <td className="py-3.5 px-4 text-right font-semibold text-on-surface">
                                    {formatCurrency(order.total)}
                                  </td>
                                  <td className="py-3.5 px-4">
                                    <span
                                      className={`px-2.5 py-1 rounded-full font-label-sm ${orderStatusClass(
                                        order.status
                                      )}`}
                                    >
                                      {formatOrderStatus(order.status)}
                                    </span>
                                  </td>
                                  <td className="py-3.5 px-6 text-right text-on-surface-variant">
                                    {order.created_at_label}
                                  </td>
                                </tr>
                              ))}
                            </tbody>
                          </table>
                        </div>
                      )}
                    </div>

                    <div className="p-6 rounded-xl bg-surface-container-lowest shadow-sm flex flex-col">
                      <div className="flex items-start justify-between gap-3">
                        <div>
                          <h2 className="font-title-lg text-title-lg text-on-surface">
                            Low Stock Alerts
                          </h2>
                          <p className="font-body-sm text-body-sm text-on-surface-variant mt-1">
                            Listings at or below 10 units
                          </p>
                        </div>
                        <span className="px-2.5 py-1 rounded-full bg-tertiary-fixed text-on-tertiary-fixed font-label-sm">
                          {overview.low_stock.length}{" "}
                          {overview.low_stock.length === 1 ? "item" : "items"}
                        </span>
                      </div>

                      {overview.low_stock.length === 0 ? (
                        <div className="flex-1 flex flex-col items-center justify-center text-center py-10">
                          <span className="material-symbols-outlined text-3xl text-primary">
                            inventory
                          </span>
                          <p className="font-body-md text-on-surface-variant mt-3 max-w-[220px]">
                            All active listings are above the restock threshold.
                          </p>
                        </div>
                      ) : (
                        <div className="flex flex-col gap-3 mt-5">
                          {overview.low_stock.map((item) => (
                            <div
                              key={item.id}
                              className="flex items-center gap-3 p-3 rounded-lg bg-surface-container-low"
                            >
                              <div className="w-10 h-10 rounded-lg bg-surface-container-high flex items-center justify-center text-on-surface-variant shrink-0">
                                <span className="material-symbols-outlined text-xl">inventory_2</span>
                              </div>
                              <div className="min-w-0 flex-1">
                                <p className="font-label-md text-label-md text-on-surface truncate">
                                  {item.title}
                                </p>
                                <p className="font-body-sm text-body-sm text-on-surface-variant">
                                  {item.sku || "No SKU"} · {formatCurrency(item.price)}
                                </p>
                              </div>
                              <div className="text-right shrink-0">
                                <p className="font-label-md text-label-md text-error">
                                  {item.stock === 0 ? "Out of stock" : `${item.stock} left`}
                                </p>
                                <button
                                  type="button"
                                  onClick={() => {
                                    setSearchQuery(item.sku);
                                    setActiveNav("inventory");
                                  }}
                                  className="font-label-sm text-label-sm text-primary hover:text-primary-container"
                                >
                                  Restock
                                </button>
                              </div>
                            </div>
                          ))}
                        </div>
                      )}

                      <div className="mt-auto pt-5">
                        <button
                          type="button"
                          onClick={() => setActiveNav("inventory")}
                          className="w-full inline-flex items-center justify-center gap-2 px-3.5 py-2.5 rounded-lg bg-surface-container-low text-on-surface hover:bg-surface-container-high transition-colors font-label-lg text-label-lg"
                        >
                          Manage inventory
                          <span className="material-symbols-outlined text-lg">arrow_forward</span>
                        </button>
                      </div>
                    </div>
                  </div>
                </>
              ) : null}
            </div>
          )}

          {/* ORDERS VIEW */}
          {activeNav === "orders" && (
            <div className="flex flex-col gap-6">
              {/* Page header */}
              <div className="flex flex-col lg:flex-row lg:items-end lg:justify-between gap-4">
                <div className="flex flex-col gap-1">
                  <div className="flex items-center gap-2.5 flex-wrap">
                    <span className="font-label-sm text-label-sm uppercase tracking-wider text-primary bg-primary-fixed px-2.5 py-1 rounded-full">
                      Fulfillment
                    </span>
                    <span className="font-body-sm text-body-sm text-on-surface-variant">
                      {company.display_hub || company.legal_name} ·{" "}
                      {formatNumber(orderSummary.orders_today)} order
                      {orderSummary.orders_today === 1 ? "" : "s"} today
                    </span>
                  </div>
                  <h1 className="font-headline-lg text-headline-lg text-on-surface">
                    Orders &amp; Fulfillment
                  </h1>
                  <p className="font-body-md text-body-md text-on-surface-variant mt-1">
                    Dispatch Howdowo Direct or self-ship parcels, print carrier labels and
                    keep every regional repair order on track.
                  </p>
                </div>
                <div className="flex items-center gap-2.5 flex-wrap">
                  <button
                    type="button"
                    onClick={handleExportOrdersCsv}
                    className="inline-flex items-center gap-2 px-4 py-2.5 rounded-lg bg-surface-container-lowest text-on-surface font-label-lg text-label-lg shadow-sm hover:bg-surface-container-low transition-colors"
                  >
                    <span className="material-symbols-outlined text-lg text-primary">
                      download
                    </span>
                    Export CSV
                  </button>
                  <button
                    type="button"
                    onClick={() => handlePrintLabels()}
                    disabled={selectedOrderIds.length === 0}
                    className="inline-flex items-center gap-2 px-4 py-2.5 rounded-lg bg-primary text-on-primary font-label-lg text-label-lg shadow-sm hover:bg-primary-container transition-colors disabled:opacity-40 disabled:cursor-not-allowed"
                  >
                    <span className="material-symbols-outlined text-lg">print</span>
                    Print labels
                    {selectedOrderIds.length > 0 ? ` (${selectedOrderIds.length})` : ""}
                  </button>
                </div>
              </div>

              {/* KPI cards */}
              <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-4">
                {[
                  {
                    label: "Total orders",
                    value: formatNumber(orderSummary.total),
                    detail: `${formatNumber(orderSummary.orders_today)} placed today`,
                    icon: "receipt_long",
                    tone: "bg-primary-fixed text-on-primary-fixed",
                  },
                  {
                    label: "Pending dispatch",
                    value: formatNumber(orderCounts.pending),
                    detail: `${formatCurrency(orderSummary.pending_value)} awaiting dispatch`,
                    icon: "schedule",
                    tone: "bg-tertiary-fixed text-on-tertiary-fixed",
                  },
                  {
                    label: "In transit",
                    value: formatNumber(orderCounts.shipped),
                    detail: `${formatNumber(orderCounts.delivered)} delivered overall`,
                    icon: "local_shipping",
                    tone: "bg-secondary-container text-primary",
                  },
                  {
                    label: "Returns",
                    value: formatNumber(orderCounts.returned),
                    detail: `${formatPercent(orderSummary.return_rate)} return rate`,
                    icon: "assignment_return",
                    tone: "bg-error-container text-on-error-container",
                  },
                ].map((card) => (
                  <div
                    key={card.label}
                    className="rounded-xl bg-surface-container-lowest p-5 shadow-sm"
                  >
                    <div className="flex items-start justify-between gap-3">
                      <div>
                        <p className="font-label-sm text-label-sm uppercase tracking-wider text-on-surface-variant">
                          {card.label}
                        </p>
                        <p className="font-display-lg text-display-lg text-on-surface mt-2">
                          {card.value}
                        </p>
                      </div>
                      <span
                        className={`w-10 h-10 rounded-lg flex items-center justify-center shrink-0 ${card.tone}`}
                      >
                        <span className="material-symbols-outlined text-xl">{card.icon}</span>
                      </span>
                    </div>
                    <p className="font-body-sm text-body-sm text-on-surface-variant mt-3">
                      {card.detail}
                    </p>
                  </div>
                ))}
              </div>

              {/* Fulfillment mix and carrier coverage, aggregated by the backend */}
              <div className="grid grid-cols-1 lg:grid-cols-3 gap-4">
                <div className="lg:col-span-2 rounded-xl bg-surface-container-lowest p-5 shadow-sm">
                  <div className="flex items-center justify-between gap-3">
                    <div>
                      <p className="font-title-md text-title-md text-on-surface">
                        Fulfillment mix
                      </p>
                      <p className="font-body-sm text-body-sm text-on-surface-variant">
                        How your live orders are being dispatched.
                      </p>
                    </div>
                    <span className="font-label-sm text-label-sm text-on-surface-variant">
                      {formatCurrency(orderSummary.gmv)} GMV
                    </span>
                  </div>
                  <div className="mt-4 flex h-2.5 rounded-full overflow-hidden bg-surface-container">
                    {orderSummary.total === 0 ? (
                      <span className="w-full bg-surface-container-high" />
                    ) : (
                      <>
                        <span
                          className="bg-primary"
                          style={{
                            width: `${clampPercent(
                              (orderSummary.fulfillment.hodowo_direct /
                                orderSummary.total) *
                                100
                            )}%`,
                          }}
                        />
                        <span
                          className="bg-secondary"
                          style={{
                            width: `${clampPercent(
                              (orderSummary.fulfillment.self_ship /
                                orderSummary.total) *
                                100
                            )}%`,
                          }}
                        />
                      </>
                    )}
                  </div>
                  <div className="mt-4 grid grid-cols-1 sm:grid-cols-2 gap-3">
                    <div className="flex items-center justify-between gap-3 rounded-lg bg-surface-container-low px-3.5 py-2.5">
                      <span className="inline-flex items-center gap-1.5 font-label-lg text-label-lg text-on-surface">
                        <span className="w-2.5 h-2.5 rounded-full bg-primary" />
                        Howdowo Direct 24h
                      </span>
                      <span className="font-label-sm text-label-sm text-on-surface-variant">
                        {formatNumber(orderSummary.fulfillment.hodowo_direct)} ·{" "}
                        {formatPercent(
                          orderSummary.total
                            ? (orderSummary.fulfillment.hodowo_direct /
                                orderSummary.total) *
                                100
                            : 0
                        )}
                      </span>
                    </div>
                    <div className="flex items-center justify-between gap-3 rounded-lg bg-surface-container-low px-3.5 py-2.5">
                      <span className="inline-flex items-center gap-1.5 font-label-lg text-label-lg text-on-surface">
                        <span className="w-2.5 h-2.5 rounded-full bg-secondary" />
                        Self-Ship
                      </span>
                      <span className="font-label-sm text-label-sm text-on-surface-variant">
                        {formatNumber(orderSummary.fulfillment.self_ship)} ·{" "}
                        {formatPercent(
                          orderSummary.total
                            ? (orderSummary.fulfillment.self_ship /
                                orderSummary.total) *
                                100
                            : 0
                        )}
                      </span>
                    </div>
                  </div>
                </div>
                <div className="rounded-xl bg-surface-container-lowest p-5 shadow-sm">
                  <div className="flex items-center justify-between gap-3">
                    <p className="font-title-md text-title-md text-on-surface">Carriers</p>
                    <span className="font-label-sm text-label-sm text-on-surface-variant">
                      {formatCurrency(orderSummary.average_order_value)} AOV
                    </span>
                  </div>
                  <p className="font-body-sm text-body-sm text-on-surface-variant mt-1">
                    Tracking coverage across dispatched parcels.
                  </p>
                  <div className="mt-4 flex flex-wrap gap-2">
                    {Object.entries(orderSummary.carrier_counts).length === 0 ? (
                      <span className="font-body-sm text-body-sm text-on-surface-variant">
                        No carriers assigned yet.
                      </span>
                    ) : (
                      Object.entries(orderSummary.carrier_counts)
                        .sort((a, b) => b[1] - a[1])
                        .map(([carrier, count]) => (
                          <span
                            key={carrier}
                            className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full bg-surface-container-low font-label-sm text-label-sm text-on-surface"
                          >
                            <span className="material-symbols-outlined text-sm text-primary">
                              local_shipping
                            </span>
                            {carrier}
                            <span className="text-on-surface-variant">×{count}</span>
                          </span>
                        ))
                    )}
                  </div>
                </div>
              </div>

              {/* Status tabs, search and fulfilment filter */}
              <div className="rounded-xl bg-surface-container-lowest shadow-sm overflow-hidden">
                <div className="flex flex-col xl:flex-row xl:items-center xl:justify-between gap-4 p-5 border-b border-surface-container">
                  <div className="flex flex-wrap items-center gap-2">
                    {(
                      [
                        { key: "all", label: "All", count: orderCounts.all },
                        { key: "pending", label: "Pending", count: orderCounts.pending },
                        { key: "shipped", label: "Shipped", count: orderCounts.shipped },
                        { key: "delivered", label: "Delivered", count: orderCounts.delivered },
                        { key: "returned", label: "Returns", count: orderCounts.returned },
                      ] as const
                    ).map((tab) => {
                      const active = orderStatusFilter === tab.key;
                      return (
                        <button
                          key={tab.key}
                          type="button"
                          onClick={() => selectOrderTab(tab.key)}
                          aria-pressed={active}
                          className={`inline-flex items-center gap-2 px-3.5 py-2 rounded-full font-label-lg text-label-lg transition-colors ${
                            active
                              ? "bg-primary text-on-primary shadow-sm"
                              : "bg-surface-container-low text-on-surface-variant hover:bg-surface-container-high hover:text-on-surface"
                          }`}
                        >
                          {tab.label}
                          <span
                            className={`min-w-5 px-1.5 py-0.5 rounded-full font-label-sm text-label-sm text-center ${
                              active
                                ? "bg-white/20 text-on-primary"
                                : "bg-surface-container-lowest text-on-surface-variant"
                            }`}
                          >
                            {formatNumber(tab.count)}
                          </span>
                        </button>
                      );
                    })}
                  </div>
                  <div className="flex flex-col sm:flex-row sm:items-center gap-2.5">
                    <div className="relative sm:w-72">
                      <span className="material-symbols-outlined absolute left-3 top-1/2 -translate-y-1/2 text-secondary text-lg">
                        search
                      </span>
                      <input
                        type="text"
                        value={orderSearchQuery}
                        onChange={(event) => {
                          setOrderSearchQuery(event.target.value);
                          setOrderPage(1);
                        }}
                        placeholder="Search orders, customers, tracking..."
                        aria-label="Search orders"
                        className="w-full pl-10 pr-9 py-2.5 rounded-lg bg-surface-container font-body-sm text-body-sm text-on-surface placeholder:text-on-surface-variant focus:outline-none focus:ring-1 focus:ring-primary"
                      />
                      {orderSearchQuery && (
                        <button
                          type="button"
                          onClick={() => {
                            setOrderSearchQuery("");
                            setOrderPage(1);
                          }}
                          title="Clear order search"
                          className="absolute right-2 top-1/2 -translate-y-1/2 p-0.5 rounded text-on-surface-variant hover:text-on-surface"
                        >
                          <span className="material-symbols-outlined text-base">close</span>
                        </button>
                      )}
                    </div>
                    <div className="relative">
                      <select
                        value={orderFulfillmentFilter}
                        onChange={(event) => {
                          setOrderFulfillmentFilter(
                            event.target.value as OrderFulfillmentFilter
                          );
                          setOrderPage(1);
                        }}
                        aria-label="Filter by fulfilment channel"
                        className="appearance-none w-full sm:w-48 pl-3 pr-9 py-2.5 rounded-lg bg-surface-container font-body-sm text-body-sm text-on-surface focus:outline-none focus:ring-1 focus:ring-primary"
                      >
                        <option value="all">All fulfillment</option>
                        <option value="hodowo_direct">Howdowo Direct 24h</option>
                        <option value="self_ship">Self-Ship</option>
                      </select>
                      <span className="material-symbols-outlined absolute right-3 top-1/2 -translate-y-1/2 text-on-surface-variant text-lg pointer-events-none">
                        expand_more
                      </span>
                    </div>
                    {orderFiltersActive && (
                      <button
                        type="button"
                        onClick={clearOrderFilters}
                        className="inline-flex items-center justify-center gap-1.5 px-3 py-2.5 rounded-lg bg-surface-container-low text-on-surface-variant font-label-sm text-label-sm hover:bg-surface-container-high hover:text-on-surface"
                      >
                        <span className="material-symbols-outlined text-base">filter_alt_off</span>
                        Clear
                      </button>
                    )}
                  </div>
                </div>

                {selectedOrderIds.length > 0 && (
                  <div className="flex flex-wrap items-center justify-between gap-3 px-5 py-3 bg-primary-fixed/60 border-b border-surface-container">
                    <span className="font-label-md text-label-md text-on-primary-fixed">
                      {selectedOrderIds.length} order
                      {selectedOrderIds.length === 1 ? "" : "s"} selected
                    </span>
                    <div className="flex items-center gap-2">
                      <button
                        type="button"
                        onClick={() => handlePrintLabels()}
                        className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-primary text-on-primary font-label-sm text-label-sm hover:bg-primary-container"
                      >
                        <span className="material-symbols-outlined text-base">print</span>
                        Print selected
                      </button>
                      <button
                        type="button"
                        onClick={() => setSelectedOrderIds([])}
                        className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-surface-container-lowest text-on-surface-variant font-label-sm text-label-sm hover:bg-surface-container-high hover:text-on-surface"
                      >
                        Clear selection
                      </button>
                    </div>
                  </div>
                )}

                {ordersError && (
                  <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 px-5 py-3 bg-error-container/60 border-b border-surface-container">
                    <span className="font-body-sm text-body-sm text-on-error-container">
                      {ordersError}
                    </span>
                    <button
                      type="button"
                      onClick={() => company && fetchOrders(company.id)}
                      className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-surface-container-lowest text-on-surface font-label-sm text-label-sm hover:bg-surface-container-high"
                    >
                      <span className="material-symbols-outlined text-base">refresh</span>
                      Retry
                    </button>
                  </div>
                )}

                <div className="overflow-x-auto">
                  <table className="w-full min-w-[1120px] text-left border-collapse">
                    <thead>
                      <tr className="bg-surface-container-low text-on-surface-variant font-label-sm uppercase">
                        <th className="py-3.5 pl-5 pr-2 w-10">
                          <input
                            type="checkbox"
                            checked={allVisibleOrdersSelected}
                            onChange={toggleSelectAllOrders}
                            aria-label="Select all visible orders"
                            className="w-4 h-4 rounded border-outline-variant text-primary focus:ring-primary"
                          />
                        </th>
                        <th className="py-3.5 px-3">Order</th>
                        <th className="py-3.5 px-3">Customer</th>
                        <th className="py-3.5 px-3">Item</th>
                        <th className="py-3.5 px-3">Fulfillment</th>
                        <th className="py-3.5 px-3">Status</th>
                        <th className="py-3.5 px-3 text-right">Total</th>
                        <th className="py-3.5 px-3 pr-5 text-right">Actions</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-surface-container font-body-sm">
                      {ordersLoading && orders.length === 0 ? (
                        <tr>
                          <td colSpan={8} className="py-14 text-center">
                            <span className="inline-flex items-center gap-2 text-on-surface-variant font-body-md">
                              <span className="material-symbols-outlined animate-spin text-primary">
                                progress_activity
                              </span>
                              Loading live orders...
                            </span>
                          </td>
                        </tr>
                      ) : visibleOrders.length === 0 ? (
                        <tr>
                          <td colSpan={8} className="py-14 text-center">
                            <div className="flex flex-col items-center justify-center gap-3">
                              <span className="w-12 h-12 rounded-full bg-surface-container-low text-primary flex items-center justify-center">
                                <span className="material-symbols-outlined text-2xl">
                                  receipt_long
                                </span>
                              </span>
                              <div>
                                <p className="font-title-md text-title-md text-on-surface">
                                  {orders.length === 0
                                    ? "No orders yet"
                                    : "No orders match this view"}
                                </p>
                                <p className="font-body-sm text-body-sm text-on-surface-variant mt-1 max-w-sm">
                                  {orders.length === 0
                                    ? `Orders placed with ${company.legal_name} will appear here as soon as they are matched to your inventory.`
                                    : "Try another status tab, fulfilment channel or search term."}
                                </p>
                              </div>
                              {orders.length > 0 && orderFiltersActive && (
                                <button
                                  type="button"
                                  onClick={clearOrderFilters}
                                  className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg bg-primary text-on-primary font-label-sm text-label-sm hover:bg-primary-container"
                                >
                                  <span className="material-symbols-outlined text-base">
                                    filter_alt_off
                                  </span>
                                  Clear filters
                                </button>
                              )}
                            </div>
                          </td>
                        </tr>
                      ) : (
                        visibleOrders.map((order) => {
                          const statusKey = order.status_key || "pending";
                          const selected = selectedOrderIds.includes(order.id);
                          const isUpdating = orderActionId === order.id;
                          const nextStatus =
                            statusKey === "pending"
                              ? "Shipped"
                              : statusKey === "shipped"
                                ? "Delivered"
                                : "";
                          const nextLabel =
                            statusKey === "pending" ? "Mark shipped" : "Mark delivered";
                          return (
                            <tr
                              key={order.id}
                              className={`transition-colors ${
                                selected
                                  ? "bg-primary-fixed/30"
                                  : "hover:bg-surface-container-low/50"
                              }`}
                            >
                              <td className="py-4 pl-5 pr-2">
                                <input
                                  type="checkbox"
                                  checked={selected}
                                  onChange={() => toggleOrderSelection(order.id)}
                                  aria-label={`Select order ${order.id}`}
                                  className="w-4 h-4 rounded border-outline-variant text-primary focus:ring-primary"
                                />
                              </td>
                              <td className="py-4 px-3">
                                <div className="font-mono font-bold text-on-surface">
                                  {order.id}
                                </div>
                                <div className="text-on-surface-variant text-xs">
                                  {order.created_at_label || order.created_at}
                                </div>
                              </td>
                              <td className="py-4 px-3">
                                <div className="font-semibold text-on-surface">
                                  {order.customer}
                                </div>
                                <div
                                  className="text-on-surface-variant text-xs max-w-[220px] truncate"
                                  title={order.destination}
                                >
                                  {order.destination || "No destination on file"}
                                </div>
                              </td>
                              <td className="py-4 px-3">
                                <div
                                  className="font-semibold text-on-surface max-w-[260px] truncate"
                                  title={order.part_needed}
                                >
                                  {order.part_needed}
                                </div>
                                <div className="text-on-surface-variant text-xs">
                                  {order.sku || "No SKU"} · Qty {order.items_count ?? 1}
                                </div>
                              </td>
                              <td className="py-4 px-3">
                                <span
                                  className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full font-label-sm text-label-sm ${orderChannelClass(
                                    order.fulfillment_channel
                                  )}`}
                                >
                                  <span className="material-symbols-outlined text-sm">
                                    {orderChannelIcon(order.fulfillment_channel)}
                                  </span>
                                  {order.fulfillment_label || "Howdowo Direct 24h"}
                                </span>
                                <div className="text-on-surface-variant text-xs mt-1.5 max-w-[210px] truncate">
                                  {order.carrier || "Carrier pending"}
                                  {order.tracking_number
                                    ? ` · ${order.tracking_number}`
                                    : ""}
                                </div>
                              </td>
                              <td className="py-4 px-3">
                                <span
                                  className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full font-label-sm text-label-sm ${orderStatusPillClass(
                                    statusKey
                                  )}`}
                                >
                                  <span className="material-symbols-outlined text-sm">
                                    {orderStatusIcon(statusKey)}
                                  </span>
                                  {order.status_label || formatOrderStatus(order.status)}
                                </span>
                                {statusKey === "returned" && order.return_reason ? (
                                  <div
                                    className="text-error text-xs mt-1.5 max-w-[190px] truncate"
                                    title={order.return_reason}
                                  >
                                    {order.return_reason}
                                  </div>
                                ) : null}
                              </td>
                              <td className="py-4 px-3 text-right font-semibold text-on-surface">
                                {formatCurrency(order.total)}
                              </td>
                              <td className="py-4 px-3 pr-5">
                                <div className="flex items-center justify-end gap-1.5">
                                  <button
                                    type="button"
                                    onClick={() => handlePrintLabels([order.id])}
                                    title="Print shipping label"
                                    className="w-8 h-8 rounded-lg inline-flex items-center justify-center text-on-surface-variant hover:bg-surface-container-high hover:text-primary transition-colors"
                                  >
                                    <span className="material-symbols-outlined text-lg">
                                      print
                                    </span>
                                  </button>
                                  {nextStatus ? (
                                    <button
                                      type="button"
                                      onClick={() =>
                                        handleOrderStatusUpdate(order.id, nextStatus)
                                      }
                                      disabled={isUpdating}
                                      title={nextLabel}
                                      className="w-8 h-8 rounded-lg inline-flex items-center justify-center text-primary hover:bg-primary-fixed transition-colors disabled:opacity-40"
                                    >
                                      <span
                                        className={`material-symbols-outlined text-lg ${
                                          isUpdating ? "animate-spin" : ""
                                        }`}
                                      >
                                        {isUpdating
                                          ? "progress_activity"
                                          : statusKey === "pending"
                                            ? "local_shipping"
                                            : "check_circle"}
                                      </span>
                                    </button>
                                  ) : null}
                                  {order.tracking_url ? (
                                    <a
                                      href={order.tracking_url}
                                      target="_blank"
                                      rel="noreferrer"
                                      title="Track shipment"
                                      className="w-8 h-8 rounded-lg inline-flex items-center justify-center text-on-surface-variant hover:bg-surface-container-high hover:text-primary transition-colors"
                                    >
                                      <span className="material-symbols-outlined text-lg">
                                        open_in_new
                                      </span>
                                    </a>
                                  ) : null}
                                </div>
                              </td>
                            </tr>
                          );
                        })
                      )}
                    </tbody>
                  </table>
                </div>

                <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3 px-5 py-4 border-t border-surface-container">
                  <p className="font-body-sm text-body-sm text-on-surface-variant">
                    Showing{" "}
                    <span className="font-semibold text-on-surface">
                      {filteredOrders.length === 0
                        ? 0
                        : (currentOrderPage - 1) * ordersPerPage + 1}
                    </span>
                    –
                    <span className="font-semibold text-on-surface">
                      {Math.min(currentOrderPage * ordersPerPage, filteredOrders.length)}
                    </span>{" "}
                    of{" "}
                    <span className="font-semibold text-on-surface">
                      {formatNumber(filteredOrders.length)}
                    </span>{" "}
                    orders
                  </p>
                  <div className="flex items-center gap-3">
                    <label className="flex items-center gap-2 font-body-sm text-body-sm text-on-surface-variant">
                      Rows per page
                      <select
                        value={ordersPerPage}
                        onChange={(event) => {
                          setOrdersPerPage(Number(event.target.value));
                          setOrderPage(1);
                        }}
                        className="px-2 py-1.5 rounded-lg bg-surface-container text-on-surface font-label-sm text-label-sm focus:outline-none focus:ring-1 focus:ring-primary"
                      >
                        <option value={8}>8</option>
                        <option value={16}>16</option>
                        <option value={24}>24</option>
                      </select>
                    </label>
                    <div className="flex items-center gap-1">
                      <button
                        type="button"
                        onClick={() =>
                          setOrderPage((page) => Math.max(1, page - 1))
                        }
                        disabled={currentOrderPage <= 1}
                        title="Previous page"
                        className="w-8 h-8 rounded-lg inline-flex items-center justify-center text-on-surface-variant hover:bg-surface-container-high hover:text-on-surface disabled:opacity-30"
                      >
                        <span className="material-symbols-outlined text-lg">
                          chevron_left
                        </span>
                      </button>
                      <span className="px-1.5 font-label-md text-label-md text-on-surface">
                        Page {currentOrderPage} of {orderPageCount}
                      </span>
                      <button
                        type="button"
                        onClick={() =>
                          setOrderPage((page) =>
                            Math.min(orderPageCount, page + 1)
                          )
                        }
                        disabled={currentOrderPage >= orderPageCount}
                        title="Next page"
                        className="w-8 h-8 rounded-lg inline-flex items-center justify-center text-on-surface-variant hover:bg-surface-container-high hover:text-on-surface disabled:opacity-30"
                      >
                        <span className="material-symbols-outlined text-lg">
                          chevron_right
                        </span>
                      </button>
                    </div>
                  </div>
                </div>
              </div>
            </div>
          )}

          {/* ANALYTICS VIEW */}
          {activeNav === "analytics" && (
            <div className="flex flex-col w-full">
              <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 mb-8">
                <div className="flex flex-col gap-1">
                  <div className="flex items-center gap-2.5 flex-wrap">
                    <span className="font-label-sm text-label-sm uppercase tracking-wider text-primary bg-primary-fixed px-2.5 py-1 rounded-full">
                      Live Telemetry
                    </span>
                    <span className="font-body-sm text-body-sm text-on-surface-variant">
                      Seller ID #{seller.id} • {company.display_hub || company.legal_name}
                    </span>
                  </div>
                  <h1 className="font-headline-lg text-headline-lg text-on-surface">
                    Store Analytics &amp; Telemetry
                  </h1>
                </div>
                <div className="flex flex-wrap items-center gap-3">
                  {analyticsLoading && analytics && (
                    <span className="inline-flex items-center gap-1.5 text-on-surface-variant font-label-sm text-label-sm">
                      <span className="material-symbols-outlined text-base animate-spin">
                        progress_activity
                      </span>
                      Refreshing
                    </span>
                  )}
                  <div className="relative">
                    <button
                      type="button"
                      onClick={() => setAnalyticsMenuOpen((open) => !open)}
                      className="flex items-center gap-2.5 px-4 py-2.5 rounded-lg bg-surface-container-lowest text-on-surface font-label-lg text-label-lg shadow-sm hover:bg-surface-container-low transition-colors"
                      aria-expanded={analyticsMenuOpen}
                      aria-haspopup="menu"
                    >
                      <span className="material-symbols-outlined text-lg text-primary">
                        calendar_today
                      </span>
                      <span>
                        {ANALYTICS_RANGE_OPTIONS.find(
                          (option) => option.value === analyticsRange
                        )?.label ?? "Last 30 Days"}
                      </span>
                      <span className="material-symbols-outlined text-lg text-on-surface-variant">
                        expand_more
                      </span>
                    </button>
                    {analyticsMenuOpen && (
                      <>
                        <button
                          type="button"
                          aria-label="Close date range menu"
                          className="fixed inset-0 z-20 cursor-default"
                          onClick={() => setAnalyticsMenuOpen(false)}
                        />
                        <div
                          role="menu"
                          className="absolute right-0 mt-2 w-48 rounded-xl bg-surface-container-lowest shadow-xl py-1.5 z-30"
                        >
                          {ANALYTICS_RANGE_OPTIONS.map((option) => {
                            const active = option.value === analyticsRange;
                            return (
                              <button
                                key={option.value}
                                type="button"
                                role="menuitem"
                                onClick={() => {
                                  setAnalyticsRange(option.value);
                                  setAnalyticsMenuOpen(false);
                                }}
                                className={`w-full text-left px-4 py-2 transition-colors ${
                                  active
                                    ? "font-label-lg text-label-lg text-primary bg-primary-fixed/40"
                                    : "font-body-md text-body-md text-on-surface hover:bg-surface-container-low"
                                }`}
                              >
                                {option.label}
                              </button>
                            );
                          })}
                        </div>
                      </>
                    )}
                  </div>
                  <button
                    type="button"
                    onClick={handleDownloadReport}
                    className="flex items-center gap-2 px-5 py-2.5 rounded-lg bg-primary text-on-primary font-label-lg text-label-lg shadow-sm hover:bg-primary-container transition-colors"
                  >
                    <span className="material-symbols-outlined text-lg">
                      picture_as_pdf
                    </span>
                    <span>Download PDF Report</span>
                  </button>
                </div>
              </div>

              {analyticsLoading && !analytics ? (
                <div className="flex flex-col items-center justify-center gap-3 py-24 text-on-surface-variant">
                  <span className="material-symbols-outlined text-3xl animate-spin text-primary">
                    progress_activity
                  </span>
                  <span className="font-body-md text-body-md">
                    Loading live store telemetry…
                  </span>
                </div>
              ) : analyticsError && !analytics ? (
                <div className="rounded-xl bg-error-container text-on-error-container p-6 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                  <div className="flex items-start gap-3">
                    <span className="material-symbols-outlined text-2xl">error</span>
                    <div>
                      <p className="font-label-lg text-label-lg">Telemetry unavailable</p>
                      <p className="font-body-sm text-body-sm mt-0.5">
                        {analyticsError}
                      </p>
                    </div>
                  </div>
                  <button
                    type="button"
                    onClick={() =>
                      company && fetchAnalytics(company.id, analyticsRange)
                    }
                    className="px-4 py-2 rounded-lg bg-error text-on-error font-label-lg text-label-lg hover:opacity-95"
                  >
                    Retry
                  </button>
                </div>
              ) : analytics ? (
                <div
                  className={`flex flex-col gap-8 ${
                    analyticsLoading ? "opacity-70" : ""
                  }`}
                >
                  <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-6">
                    <div className="bg-surface-container-lowest rounded-xl p-6 shadow-sm hover:shadow-md transition-all flex flex-col justify-between gap-4">
                      <div className="flex items-center justify-between gap-3">
                        <span className="font-label-md text-label-md text-on-surface-variant uppercase tracking-wider">
                          Gross Merchandise Value
                        </span>
                        <span className="w-9 h-9 rounded-lg bg-primary-fixed text-primary flex items-center justify-center shrink-0">
                          <span className="material-symbols-outlined text-xl">
                            payments
                          </span>
                        </span>
                      </div>
                      <div className="flex items-baseline justify-between gap-2 flex-wrap">
                        <span className="font-display-lg text-display-lg text-on-surface">
                          {formatWholeCurrency(analytics.kpis.gmv)}
                        </span>
                        <span
                          className={`inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full font-label-sm text-label-sm ${deltaBadgeClass(
                            analytics.kpis.gmv_delta_pct
                          )}`}
                        >
                          <span className="material-symbols-outlined text-xs">
                            {deltaIcon(analytics.kpis.gmv_delta_pct)}
                          </span>
                          {formatSignedPercent(analytics.kpis.gmv_delta_pct)}
                        </span>
                      </div>
                      <div className="flex items-center justify-between pt-1 gap-3">
                        <span className="font-body-sm text-body-sm text-on-surface-variant">
                          vs. {formatWholeCurrency(analytics.kpis.previous_gmv)} prev. period
                        </span>
                        <AnalyticsSparkline
                          values={analytics.kpis.gmv_sparkline}
                          color="#26008c"
                        />
                      </div>
                    </div>

                    <div className="bg-surface-container-lowest rounded-xl p-6 shadow-sm hover:shadow-md transition-all flex flex-col justify-between gap-4">
                      <div className="flex items-center justify-between gap-3">
                        <span className="font-label-md text-label-md text-on-surface-variant uppercase tracking-wider">
                          Catalog Conversion
                        </span>
                        <span className="w-9 h-9 rounded-lg bg-secondary-container text-secondary flex items-center justify-center shrink-0">
                          <span className="material-symbols-outlined text-xl">
                            ads_click
                          </span>
                        </span>
                      </div>
                      <div className="flex items-baseline justify-between gap-2 flex-wrap">
                        <span className="font-display-lg text-display-lg text-on-surface">
                          {formatPercent(analytics.kpis.catalog_conversion)}
                        </span>
                        <span
                          className={`inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full font-label-sm text-label-sm ${deltaBadgeClass(
                            analytics.kpis.conversion_delta_pp
                          )}`}
                        >
                          <span className="material-symbols-outlined text-xs">
                            {deltaIcon(analytics.kpis.conversion_delta_pp)}
                          </span>
                          {formatSignedPoints(analytics.kpis.conversion_delta_pp)}
                        </span>
                      </div>
                      <div className="flex items-center justify-between pt-1 gap-3">
                        <span className="font-body-sm text-body-sm text-on-surface-variant">
                          {formatNumber(analytics.kpis.viewed_skus)} of{" "}
                          {formatNumber(analytics.kpis.active_skus)} active SKUs
                          viewed · {formatNumber(analytics.kpis.product_views)}{" "}
                          product views
                        </span>
                        <AnalyticsSparkline
                          values={analytics.kpis.conversion_sparkline}
                          color="#565e74"
                        />
                      </div>
                    </div>

                    <div className="bg-surface-container-lowest rounded-xl p-6 shadow-sm hover:shadow-md transition-all flex flex-col justify-between gap-4">
                      <div className="flex items-center justify-between gap-3">
                        <span className="font-label-md text-label-md text-on-surface-variant uppercase tracking-wider">
                          Avg Order Value
                        </span>
                        <span className="w-9 h-9 rounded-lg bg-tertiary-fixed text-on-tertiary-fixed flex items-center justify-center shrink-0">
                          <span className="material-symbols-outlined text-xl">
                            shopping_bag
                          </span>
                        </span>
                      </div>
                      <div className="flex items-baseline justify-between gap-2 flex-wrap">
                        <span className="font-display-lg text-display-lg text-on-surface">
                          {formatCurrency(analytics.kpis.average_order_value)}
                        </span>
                        <span
                          className={`inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full font-label-sm text-label-sm ${deltaBadgeClass(
                            analytics.kpis.aov_delta_amount
                          )}`}
                        >
                          <span className="material-symbols-outlined text-xs">
                            {deltaIcon(analytics.kpis.aov_delta_amount)}
                          </span>
                          {formatSignedCurrency(analytics.kpis.aov_delta_amount)}
                        </span>
                      </div>
                      <div className="flex items-center justify-between pt-1 gap-3">
                        <span className="font-body-sm text-body-sm text-on-surface-variant">
                          {formatNumber(analytics.kpis.fulfilled_orders)} fulfilled orders
                        </span>
                        <AnalyticsSparkline
                          values={analytics.kpis.aov_sparkline}
                          color="#5c3800"
                        />
                      </div>
                    </div>

                    <div className="bg-surface-container-lowest rounded-xl p-6 shadow-sm hover:shadow-md transition-all flex flex-col justify-between gap-4">
                      <div className="flex items-center justify-between gap-3">
                        <span className="font-label-md text-label-md text-on-surface-variant uppercase tracking-wider">
                          AI Diagnostic Match Rate
                        </span>
                        <span className="w-9 h-9 rounded-lg bg-primary text-on-primary flex items-center justify-center shrink-0">
                          <span className="material-symbols-outlined text-xl">
                            auto_awesome
                          </span>
                        </span>
                      </div>
                      <div className="flex items-baseline justify-between gap-2 flex-wrap">
                        <span className="font-display-lg text-display-lg text-primary">
                          {formatPercent(analytics.kpis.ai_matched_share, 0)}
                        </span>
                        <span
                          className={`inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full font-label-sm text-label-sm ${deltaBadgeClass(
                            analytics.kpis.ai_matched_delta_pp
                          )}`}
                        >
                          <span className="material-symbols-outlined text-xs">
                            bolt
                          </span>
                          {formatSignedPoints(analytics.kpis.ai_matched_delta_pp)}
                        </span>
                      </div>
                      <div className="flex flex-col gap-2">
                        <div className="w-full bg-surface-container rounded-full h-2 overflow-hidden">
                          <div
                            className="bg-primary h-2 rounded-full transition-all duration-500"
                            style={{
                              width: `${clampPercent(
                                analytics.kpis.ai_matched_share
                              )}%`,
                            }}
                          />
                        </div>
                        <span className="font-body-sm text-body-sm text-on-surface-variant">
                          {formatNumber(analytics.kpis.ai_matches)} of{" "}
                          {formatNumber(analytics.kpis.ai_diagnostics)} AI
                          diagnostics matched ·{" "}
                          {formatNumber(analytics.kpis.unique_sessions)} sessions
                        </span>
                      </div>
                    </div>
                  </div>

                  <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
                    <div className="lg:col-span-8 bg-surface-container-lowest rounded-xl p-6 shadow-sm flex flex-col justify-between">
                      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 mb-6">
                        <div>
                          <h2 className="font-title-lg text-title-lg text-on-surface">
                            Sales &amp; Revenue Trend
                          </h2>
                          <p className="font-body-sm text-body-sm text-on-surface-variant">
                            Gross revenue (bars) vs. AI part matches (line)
                          </p>
                        </div>
                        <div className="flex items-center gap-4">
                          <div className="flex items-center gap-2">
                            <span className="w-3 h-3 rounded-sm bg-primary" />
                            <span className="font-label-sm text-label-sm text-on-surface-variant">
                              Revenue ($)
                            </span>
                          </div>
                          <div className="flex items-center gap-2">
                            <span className="w-3 h-0.5 bg-on-tertiary-container" />
                            <span className="font-label-sm text-label-sm text-on-surface-variant">
                              AI Matches
                            </span>
                          </div>
                        </div>
                      </div>
                      <AnalyticsTrendChart series={analytics.series} />
                    </div>

                    <div className="lg:col-span-4 bg-surface-container-lowest rounded-xl p-6 shadow-sm flex flex-col justify-between">
                      <div className="flex items-center justify-between mb-6 gap-3">
                        <div>
                          <h2 className="font-title-lg text-title-lg text-on-surface">
                            Sales by Category
                          </h2>
                          <p className="font-body-sm text-body-sm text-on-surface-variant">
                            Share of {formatWholeCurrency(analytics.kpis.gmv)} GMV
                          </p>
                        </div>
                        <span className="material-symbols-outlined text-on-surface-variant">
                          pie_chart
                        </span>
                      </div>
                      {analytics.categories.length === 0 ? (
                        <div className="flex-1 flex items-center justify-center py-10 text-center text-on-surface-variant font-body-sm text-body-sm">
                          No category revenue recorded for this period.
                        </div>
                      ) : (
                        <div className="flex flex-col gap-5">
                          {analytics.categories.map((category, index) => (
                            <div
                              key={category.name}
                              className="flex flex-col gap-2"
                            >
                              <div className="flex items-center justify-between gap-2">
                                <span className="font-label-lg text-label-lg text-on-surface truncate">
                                  {category.name}
                                </span>
                                <span
                                  className={`font-label-md text-label-md shrink-0 ${
                                    ANALYTICS_TEXT_COLORS[index] ??
                                    "text-on-surface-variant"
                                  }`}
                                >
                                  {formatPercent(category.share, 0)} •{" "}
                                  {formatWholeCurrency(category.revenue)}
                                </span>
                              </div>
                              <div className="w-full h-2.5 bg-surface-container rounded-full overflow-hidden">
                                <div
                                  className={`h-full rounded-full ${
                                    ANALYTICS_BAR_COLORS[index] ?? "bg-primary"
                                  }`}
                                  style={{
                                    width: `${clampPercent(category.share)}%`,
                                  }}
                                />
                              </div>
                            </div>
                          ))}
                        </div>
                      )}
                      <div className="mt-6 p-3.5 rounded-lg bg-surface-container-low flex items-center justify-between gap-3">
                        <span className="font-body-sm text-body-sm text-on-surface-variant">
                          Fastest growing
                        </span>
                        {analytics.fastest_growing ? (
                          <span className="font-label-md text-label-md text-primary text-right">
                            {analytics.fastest_growing.name} (
                            {formatSignedPercent(
                              analytics.fastest_growing.growth_pct
                            )}
                            )
                          </span>
                        ) : (
                          <span className="font-label-md text-label-md text-on-surface-variant text-right">
                            No prior-period baseline
                          </span>
                        )}
                      </div>
                    </div>
                  </div>

                  <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
                    <div className="lg:col-span-9 bg-surface-container-lowest rounded-xl p-6 shadow-sm overflow-hidden">
                      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 mb-5">
                        <div>
                          <h2 className="font-title-lg text-title-lg text-on-surface">
                            Top Performing SKUs
                          </h2>
                          <p className="font-body-sm text-body-sm text-on-surface-variant">
                            Ranked by revenue, product views and AI matches
                            recorded in the selected period
                          </p>
                        </div>
                        <span className="font-label-md text-label-md text-primary bg-primary-fixed px-3 py-1 rounded-full self-start sm:self-auto">
                          Showing top {analytics.top_skus.length} of{" "}
                          {analytics.total_skus} SKUs
                        </span>
                      </div>
                      <div className="overflow-x-auto">
                        <table className="w-full text-left border-collapse">
                          <thead>
                            <tr className="bg-surface-container-low">
                              <th className="py-3 px-4 rounded-l-lg font-label-md text-label-md text-on-surface-variant uppercase tracking-wider">
                                SKU
                              </th>
                              <th className="py-3 px-4 font-label-md text-label-md text-on-surface-variant uppercase tracking-wider">
                                Product Name
                              </th>
                              <th className="py-3 px-4 font-label-md text-label-md text-on-surface-variant uppercase tracking-wider text-right">
                                Views
                              </th>
                              <th className="py-3 px-4 font-label-md text-label-md text-on-surface-variant uppercase tracking-wider text-right">
                                AI Matches
                              </th>
                              <th className="py-3 px-4 font-label-md text-label-md text-on-surface-variant uppercase tracking-wider text-right">
                                Orders
                              </th>
                              <th className="py-3 px-4 rounded-r-lg font-label-md text-label-md text-on-surface-variant uppercase tracking-wider text-right">
                                Revenue
                              </th>
                            </tr>
                          </thead>
                          <tbody>
                            {analytics.top_skus.length === 0 ? (
                              <tr>
                                <td
                                  colSpan={6}
                                  className="py-12 text-center text-on-surface-variant font-body-md text-body-md"
                                >
                                  No SKU sales or views recorded for this period.
                                </td>
                              </tr>
                            ) : (
                              analytics.top_skus.map((row, index) => (
                                <tr
                                  key={`${row.sku}-${index}`}
                                  className={`hover:bg-surface-container-low/60 transition-colors ${
                                    index % 2 === 1
                                      ? "bg-surface-container-low/30"
                                      : ""
                                  }`}
                                >
                                  <td className="py-3.5 px-4 font-label-md text-label-md text-primary whitespace-nowrap">
                                    {row.sku || "No SKU"}
                                  </td>
                                  <td className="py-3.5 px-4 font-label-lg text-label-lg text-on-surface">
                                    {row.title}
                                  </td>
                                  <td className="py-3.5 px-4 font-body-md text-body-md text-on-surface-variant text-right">
                                    {formatNumber(row.views)}
                                  </td>
                                  <td className="py-3.5 px-4 text-right">
                                    <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full bg-primary-fixed text-on-primary-fixed font-label-sm text-label-sm">
                                      {formatNumber(row.ai_matches)}
                                    </span>
                                  </td>
                                  <td className="py-3.5 px-4 font-label-lg text-label-lg text-on-surface text-right">
                                    {formatNumber(row.orders)}
                                  </td>
                                  <td className="py-3.5 px-4 font-label-lg text-label-lg text-on-surface text-right">
                                    {formatWholeCurrency(row.revenue)}
                                  </td>
                                </tr>
                              ))
                            )}
                          </tbody>
                        </table>
                      </div>
                    </div>

                    <div className="lg:col-span-3 bg-primary text-on-primary rounded-xl p-6 shadow-md flex flex-col justify-between gap-6">
                      <div className="flex items-center justify-between gap-3">
                        <span className="font-label-md text-label-md uppercase tracking-wider text-on-primary-container">
                          Return Rate &amp; Quality
                        </span>
                        <span className="material-symbols-outlined text-on-primary-container">
                          verified_user
                        </span>
                      </div>
                      <div className="flex flex-col gap-1">
                        <div className="flex items-baseline gap-2 flex-wrap">
                          <span className="font-display-lg text-display-lg text-on-primary">
                            {formatPercent(analytics.quality.return_rate)}
                          </span>
                          <span className="font-label-sm text-label-sm px-2 py-0.5 rounded-full bg-on-primary/15 text-on-primary">
                            {analytics.quality.returned_orders === 0
                              ? "No returns"
                              : `${analytics.quality.returned_orders} returned`}
                          </span>
                        </div>
                        <span className="font-body-sm text-body-sm text-on-primary-container">
                          Return rate across{" "}
                          {formatNumber(analytics.quality.total_orders)} orders
                        </span>
                      </div>
                      <div className="flex flex-col gap-3">
                        <div className="flex items-center justify-between text-on-primary gap-3">
                          <span className="font-body-sm text-body-sm text-on-primary-container">
                            AI Fitment Accuracy
                          </span>
                          <span className="font-label-md text-label-md">
                            {formatPercent(analytics.quality.fitment_accuracy)}
                          </span>
                        </div>
                        <div className="w-full h-2 bg-on-primary/20 rounded-full overflow-hidden">
                          <div
                            className="h-full bg-tertiary-fixed-dim rounded-full transition-all duration-500"
                            style={{
                              width: `${clampPercent(
                                analytics.quality.fitment_accuracy
                              )}%`,
                            }}
                          />
                        </div>
                        <div className="flex items-center justify-between text-on-primary pt-1 gap-3">
                          <span className="font-body-sm text-body-sm text-on-primary-container">
                            Defect-Free Dispatch
                          </span>
                          <span className="font-label-md text-label-md">
                            {formatPercent(
                              analytics.quality.defect_free_dispatch
                            )}
                          </span>
                        </div>
                      </div>
                      <div className="p-3 rounded-lg bg-on-primary/10 flex items-center gap-2.5">
                        <span className="material-symbols-outlined text-tertiary-fixed-dim text-lg">
                          {analytics.quality.warranty_escalations === 0
                            ? "check_circle"
                            : "warning"}
                        </span>
                        <span className="font-body-sm text-body-sm text-on-primary">
                          {analytics.quality.warranty_escalations === 0
                            ? `No warranty escalations in ${analytics.range.label.toLowerCase()}`
                            : `${analytics.quality.warranty_escalations} warranty escalation${
                                analytics.quality.warranty_escalations === 1
                                  ? ""
                                  : "s"
                              } in ${analytics.range.label.toLowerCase()}`}
                        </span>
                      </div>
                    </div>
                  </div>

                  <p className="font-body-sm text-body-sm text-on-surface-variant">
                    Metrics are computed live by the marketplace backend from
                    seller orders, real product-detail views, AI diagnosis and
                    part-match events, return/warranty status changes and
                    catalog SKUs. Catalog conversion is the share of viewed SKUs
                    that sold in the period; AI diagnostic match rate is the
                    share of diagnoses that resolved to one of your SKUs.
                  </p>
                </div>
              ) : null}
            </div>
          )}

          {/* TEAM APPROVALS VIEW */}
          {activeNav === "approvals" && seller.is_admin && (
            <div className="flex flex-col w-full">
              <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 mb-8">
                <div className="flex flex-col gap-1">
                  <span className="font-label-sm text-label-sm uppercase tracking-wider text-primary bg-primary-fixed px-2.5 py-1 rounded-full self-start">
                    Company Administration
                  </span>
                  <h1 className="font-headline-lg text-headline-lg text-on-surface">
                    Team Access Requests
                  </h1>
                  <p className="font-body-md text-body-md text-on-surface-variant">
                    Colleagues who verified their work email and are waiting to join{" "}
                    {company.legal_name}.
                  </p>
                </div>
                <button
                  type="button"
                  onClick={() => void fetchApprovals()}
                  className="flex items-center gap-2 px-4 py-2.5 rounded-lg bg-surface-container-lowest font-label-lg text-label-lg text-on-surface shadow-sm hover:bg-surface-container-low transition-colors"
                >
                  <span className="material-symbols-outlined text-lg text-primary">refresh</span>
                  Refresh
                </button>
              </div>

              <form
                onSubmit={handleInvite}
                className="mb-6 bg-surface-container-lowest rounded-xl shadow-sm p-5 flex flex-col lg:flex-row lg:items-end gap-4"
              >
                <div className="flex flex-col gap-1 flex-1">
                  <label className="font-label-md text-label-md text-on-surface font-semibold" htmlFor="invite-name">
                    Colleague name (optional)
                  </label>
                  <input
                    id="invite-name"
                    type="text"
                    value={inviteName}
                    onChange={(e) => setInviteName(e.target.value)}
                    placeholder="e.g. Anna Schmidt"
                    className="h-11 px-3 rounded-lg bg-surface-container-low border border-outline-variant/50 focus:outline-none focus:ring-2 focus:ring-primary"
                  />
                </div>
                <div className="flex flex-col gap-1 flex-1">
                  <label className="font-label-md text-label-md text-on-surface font-semibold" htmlFor="invite-email">
                    Corporate work email
                  </label>
                  <input
                    id="invite-email"
                    type="email"
                    required
                    value={inviteEmail}
                    onChange={(e) => setInviteEmail(e.target.value)}
                    placeholder="colleague@company.com"
                    className="h-11 px-3 rounded-lg bg-surface-container-low border border-outline-variant/50 focus:outline-none focus:ring-2 focus:ring-primary"
                  />
                </div>
                <button
                  type="submit"
                  disabled={inviteSubmitting}
                  className="h-11 px-5 rounded-lg bg-primary text-on-primary font-label-lg text-label-lg hover:bg-primary-container transition-colors disabled:opacity-60 flex items-center justify-center gap-2"
                >
                  <span className="material-symbols-outlined text-lg">person_add</span>
                  {inviteSubmitting ? "Inviting..." : "Invite colleague"}
                </button>
                {inviteMessage && (
                  <p className="font-body-sm text-body-sm text-on-surface-variant lg:max-w-xs">
                    {inviteMessage}
                  </p>
                )}
              </form>

              <div className="bg-surface-container-lowest rounded-xl shadow-sm overflow-hidden">
                {approvalsLoading ? (
                  <div className="p-10 flex items-center justify-center gap-3 text-on-surface-variant font-label-lg">
                    <span className="material-symbols-outlined animate-spin">progress_activity</span>
                    Loading requests...
                  </div>
                ) : approvalsError ? (
                  <div className="p-10 text-center text-error font-label-lg">{approvalsError}</div>
                ) : approvals.length === 0 ? (
                  <div className="p-10 flex flex-col items-center gap-2 text-center">
                    <span className="material-symbols-outlined text-4xl text-secondary">verified_user</span>
                    <p className="font-title-md text-title-md text-on-surface">No pending requests</p>
                    <p className="font-body-sm text-body-sm text-on-surface-variant">
                      New colleagues who verify a company email will appear here.
                    </p>
                  </div>
                ) : (
                  <table className="w-full text-left">
                    <thead className="bg-surface-container-low font-label-sm text-label-sm uppercase tracking-wider text-on-surface-variant">
                      <tr>
                        <th className="px-6 py-3">Name</th>
                        <th className="px-6 py-3">Work email</th>
                        <th className="px-6 py-3">Requested role</th>
                        <th className="px-6 py-3">Status</th>
                        <th className="px-6 py-3 text-right">Actions</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-surface-container">
                      {approvals.map((row) => (
                        <tr key={row.id} className="hover:bg-surface-container-low/60 transition-colors">
                          <td className="px-6 py-4 font-label-lg text-label-lg text-on-surface">
                            {row.full_name}
                          </td>
                          <td className="px-6 py-4 font-body-sm text-body-sm text-on-surface-variant">
                            {row.email}
                          </td>
                          <td className="px-6 py-4 font-body-sm text-body-sm text-on-surface-variant">
                            {row.role}
                          </td>
                          <td className="px-6 py-4">
                            <span className="font-label-sm text-label-sm px-2.5 py-1 rounded-full bg-secondary-container text-on-secondary-container">
                              {row.status === "pending_admin_approval"
                                ? "Awaiting approval"
                                : "Manual review"}
                            </span>
                          </td>
                          <td className="px-6 py-4">
                            <div className="flex items-center justify-end gap-2">
                              <button
                                type="button"
                                onClick={() => void handleApproval(row.id, "reject")}
                                className="px-3 py-1.5 rounded-lg font-label-md text-label-md text-error hover:bg-error-container/40 transition-colors"
                              >
                                Reject
                              </button>
                              <button
                                type="button"
                                onClick={() => void handleApproval(row.id, "approve")}
                                className="px-3 py-1.5 rounded-lg font-label-md text-label-md bg-primary text-on-primary hover:bg-primary-container transition-colors"
                              >
                                Approve
                              </button>
                            </div>
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                )}
              </div>
            </div>
          )}

          {/* PLATFORM COMPANY REVIEWS VIEW */}
          {activeNav === "company-review" && seller.is_platform_admin && (
            <div className="flex flex-col w-full">
              <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 mb-8">
                <div className="flex flex-col gap-1">
                  <span className="font-label-sm text-label-sm uppercase tracking-wider text-primary bg-primary-fixed px-2.5 py-1 rounded-full self-start">
                    Platform Administration
                  </span>
                  <h1 className="font-headline-lg text-headline-lg text-on-surface">
                    Company Verifications
                  </h1>
                  <p className="font-body-md text-body-md text-on-surface-variant">
                    Companies that completed email verification but could not be
                    matched automatically in the GLEIF registry.
                  </p>
                </div>
                <button
                  type="button"
                  onClick={() => void fetchCompanyReviews()}
                  className="flex items-center gap-2 px-4 py-2.5 rounded-lg bg-surface-container-lowest font-label-lg text-label-lg text-on-surface shadow-sm hover:bg-surface-container-low transition-colors"
                >
                  <span className="material-symbols-outlined text-lg text-primary">refresh</span>
                  Refresh
                </button>
              </div>

              <div className="bg-surface-container-lowest rounded-xl shadow-sm overflow-hidden">
                {companyReviewsLoading ? (
                  <div className="p-10 flex items-center justify-center gap-3 text-on-surface-variant font-label-lg">
                    <span className="material-symbols-outlined animate-spin">progress_activity</span>
                    Loading companies...
                  </div>
                ) : companyReviewsError ? (
                  <div className="p-10 text-center text-error font-label-lg">{companyReviewsError}</div>
                ) : companyReviews.length === 0 ? (
                  <div className="p-10 flex flex-col items-center gap-2 text-center">
                    <span className="material-symbols-outlined text-4xl text-secondary">domain_verification</span>
                    <p className="font-title-md text-title-md text-on-surface">No companies awaiting review</p>
                    <p className="font-body-sm text-body-sm text-on-surface-variant">
                      Registrations that request manual verification will appear here.
                    </p>
                  </div>
                ) : (
                  <table className="w-full text-left">
                    <thead className="bg-surface-container-low font-label-sm text-label-sm uppercase tracking-wider text-on-surface-variant">
                      <tr>
                        <th className="px-6 py-3">Company</th>
                        <th className="px-6 py-3">GLEIF</th>
                        <th className="px-6 py-3">VAT</th>
                        <th className="px-6 py-3">Contact</th>
                        <th className="px-6 py-3">Status</th>
                        <th className="px-6 py-3 text-right">Actions</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-surface-container">
                      {companyReviews.map((row) => {
                        const contact = row.contacts?.[0];
                        const vat = row.vat_validation || {};
                        return (
                          <tr key={row.id} className="hover:bg-surface-container-low/60 transition-colors align-top">
                            <td className="px-6 py-4">
                              <p className="font-label-lg text-label-lg text-on-surface">{row.legal_name}</p>
                              <p className="font-body-sm text-body-sm text-on-surface-variant">
                                {row.classification_label || row.classification || "Unclassified"}
                              </p>
                              {row.warehouse_location && (
                                <p className="font-body-sm text-body-sm text-on-surface-variant">
                                  {row.warehouse_location}
                                </p>
                              )}
                            </td>
                            <td className="px-6 py-4 font-body-sm text-body-sm text-on-surface-variant">
                              <p>{row.lei || "No LEI match"}</p>
                              <p>{row.gleif_name || row.gleif_verification?.message || "—"}</p>
                              {row.gleif_country && <p>{row.gleif_country}</p>}
                              <span
                                className={`font-label-sm text-label-sm px-2 py-0.5 rounded-full ${
                                  row.gleif_found
                                    ? "bg-primary-fixed text-on-primary-fixed"
                                    : "bg-secondary-container text-on-secondary-container"
                                }`}
                              >
                                {row.gleif_found === true
                                  ? "GLEIF verified"
                                  : row.gleif_found === false
                                  ? "Not found in GLEIF"
                                  : "GLEIF unchecked"}
                              </span>
                            </td>
                            <td className="px-6 py-4 font-body-sm text-body-sm text-on-surface-variant">
                              <p>{row.vat_id || "—"}</p>
                              <p>
                                {vat.valid === true
                                  ? `VIES: ${vat.name || "valid"}`
                                  : vat.valid === false
                                  ? "VIES: invalid"
                                  : "VIES: unchecked"}
                              </p>
                            </td>
                            <td className="px-6 py-4 font-body-sm text-body-sm text-on-surface-variant">
                              {contact ? (
                                <>
                                  <p className="text-on-surface">{contact.full_name || "—"}</p>
                                  <p>{contact.email}</p>
                                  <p>{contact.role}</p>
                                </>
                              ) : (
                                "—"
                              )}
                            </td>
                            <td className="px-6 py-4">
                              <span className="font-label-sm text-label-sm px-2.5 py-1 rounded-full bg-secondary-container text-on-secondary-container">
                                {row.status === "pending_domain" ? "Pending domain" : "Manual review"}
                              </span>
                              {row.review?.reason && (
                                <p className="mt-2 font-body-sm text-body-sm text-on-surface-variant max-w-xs">
                                  {row.review.reason}
                                </p>
                              )}
                            </td>
                            <td className="px-6 py-4">
                              <div className="flex items-center justify-end gap-2">
                                <button
                                  type="button"
                                  disabled={companyReviewBusyId === row.id}
                                  onClick={() => void handleCompanyReview(row.id, "reject")}
                                  className="px-3 py-1.5 rounded-lg font-label-md text-label-md text-error hover:bg-error-container/40 transition-colors disabled:opacity-50"
                                >
                                  Reject
                                </button>
                                <button
                                  type="button"
                                  disabled={companyReviewBusyId === row.id}
                                  onClick={() => void handleCompanyReview(row.id, "approve")}
                                  className="px-3 py-1.5 rounded-lg font-label-md text-label-md bg-primary text-on-primary hover:bg-primary-container transition-colors disabled:opacity-50"
                                >
                                  Verify company
                                </button>
                              </div>
                            </td>
                          </tr>
                        );
                      })}
                    </tbody>
                  </table>
                )}
              </div>
            </div>
          )}
        </main>
      </div>

      {/* Add / Edit Product Modal */}
      {productModalOpen && (
        <div className="fixed inset-0 z-50 bg-inverse-surface/60 backdrop-blur-sm flex items-center justify-center p-4">
          <div className="bg-surface-container-lowest max-w-lg w-full rounded-2xl p-6 shadow-xl flex flex-col gap-4">
            <div className="flex items-center justify-between">
              <h3 className="font-headline-md text-headline-md text-on-surface">
                {editingProduct ? "Edit Product Listing" : "Add New Product to Catalog"}
              </h3>
              <button
                type="button"
                onClick={() => setProductModalOpen(false)}
                className="text-on-surface-variant hover:text-on-surface p-1 rounded-lg"
              >
                <span className="material-symbols-outlined text-xl">close</span>
              </button>
            </div>

            <form className="flex flex-col gap-3.5" onSubmit={handleSaveProduct}>
              <div className="flex flex-col gap-1">
                <label className="font-label-md text-on-surface">Product Title</label>
                <input
                  required
                  type="text"
                  value={formTitle}
                  onChange={(e) => setFormTitle(e.target.value)}
                  placeholder="e.g. Bosch Genuine OEM Heating Element"
                  className="h-11 px-3 rounded-lg bg-surface-container-low border border-outline-variant/50 focus:outline-none focus:ring-2 focus:ring-primary"
                />
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div className="flex flex-col gap-1">
                  <label className="font-label-md text-on-surface">SKU Code</label>
                  <input
                    required
                    type="text"
                    value={formSku}
                    onChange={(e) => setFormSku(e.target.value)}
                    placeholder="e.g. BSH-00991234"
                    className="h-11 px-3 rounded-lg bg-surface-container-low border border-outline-variant/50 focus:outline-none focus:ring-2 focus:ring-primary"
                  />
                </div>
                <div className="flex flex-col gap-1">
                  <label className="font-label-md text-on-surface">Category</label>
                  <input
                    required
                    type="text"
                    value={formCategory}
                    onChange={(e) => setFormCategory(e.target.value)}
                    className="h-11 px-3 rounded-lg bg-surface-container-low border border-outline-variant/50 focus:outline-none focus:ring-2 focus:ring-primary"
                  />
                </div>
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div className="flex flex-col gap-1">
                  <label className="font-label-md text-on-surface">Appliance Compatibility</label>
                  <input
                    type="text"
                    value={formCompatibility}
                    onChange={(e) => setFormCompatibility(e.target.value)}
                    placeholder="e.g. Serie 4, Serie 6"
                    className="h-11 px-3 rounded-lg bg-surface-container-low border border-outline-variant/50 focus:outline-none focus:ring-2 focus:ring-primary"
                  />
                </div>
                <div className="flex flex-col gap-1">
                  <label className="font-label-md text-on-surface">Condition</label>
                  <select
                    value={formCondition}
                    onChange={(e) => setFormCondition(e.target.value)}
                    className="h-11 px-3 rounded-lg bg-surface-container-low border border-outline-variant/50 focus:outline-none focus:ring-2 focus:ring-primary"
                  >
                    <option value="Brand New OEM">Brand New OEM</option>
                    <option value="Factory Boxed">Factory Boxed</option>
                    <option value="Certified Refurbished">Certified Refurbished</option>
                  </select>
                </div>
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div className="flex flex-col gap-1">
                  <label className="font-label-md text-on-surface">Unit Price ($)</label>
                  <input
                    required
                    type="number"
                    step="0.01"
                    min="0.01"
                    value={formPrice}
                    onChange={(e) => setFormPrice(e.target.value)}
                    placeholder="38.50"
                    className="h-11 px-3 rounded-lg bg-surface-container-low border border-outline-variant/50 focus:outline-none focus:ring-2 focus:ring-primary"
                  />
                </div>
                <div className="flex flex-col gap-1">
                  <label className="font-label-md text-on-surface">Stock Level</label>
                  <input
                    required
                    type="number"
                    min="0"
                    value={formStock}
                    onChange={(e) => setFormStock(e.target.value)}
                    placeholder="50"
                    className="h-11 px-3 rounded-lg bg-surface-container-low border border-outline-variant/50 focus:outline-none focus:ring-2 focus:ring-primary"
                  />
                </div>
              </div>

              <div className="flex items-center justify-end gap-3 mt-2">
                <button
                  type="button"
                  onClick={() => setProductModalOpen(false)}
                  className="px-4 py-2.5 rounded-lg bg-surface-container-high text-on-surface font-label-lg"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={isSavingProduct}
                  className="px-4 py-2.5 rounded-lg bg-primary text-on-primary font-label-lg hover:bg-primary-container disabled:opacity-60"
                >
                  {isSavingProduct ? "Saving..." : editingProduct ? "Save Changes" : "Create Product"}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Delete Product Confirmation Modal Overlay */}
      {deleteTarget && (
        <div className="fixed inset-0 z-50 bg-inverse-surface/60 backdrop-blur-sm flex items-center justify-center p-4">
          <div className="bg-surface-container-lowest max-w-md w-full rounded-2xl p-6 shadow-xl flex flex-col gap-4">
            <div className="flex items-center justify-between">
              <div className="w-12 h-12 rounded-xl bg-error-container text-error flex items-center justify-center">
                <span className="material-symbols-outlined text-2xl">warning</span>
              </div>
              <button
                type="button"
                onClick={() => setDeleteTarget(null)}
                className="text-on-surface-variant hover:text-on-surface p-1 rounded-lg"
              >
                <span className="material-symbols-outlined text-xl">close</span>
              </button>
            </div>
            <div className="flex flex-col">
              <h3 className="font-headline-md text-headline-md text-on-surface tracking-tight">
                Remove Product from Catalog?
              </h3>
              <p className="font-body-md text-body-md text-on-surface-variant mt-1.5 leading-relaxed">
                Are you sure you want to delete{" "}
                <span className="font-semibold text-on-surface">{deleteTarget.title}</span> (
                <span className="font-mono text-on-surface-variant">{deleteTarget.sku}</span>)? This action
                de-lists the item immediately from the Howdowo Marketplace and cancels any pending diagnostic
                mappings.
              </p>
            </div>
            <div className="p-3 bg-surface-container-low rounded-lg flex items-start gap-2.5">
              <span className="material-symbols-outlined text-on-tertiary-container text-lg mt-0.5">info</span>
              <p className="text-on-surface-variant font-body-sm text-body-sm leading-snug">
                Orders already placed for this SKU will remain active in the Orders panel for fulfillment.
              </p>
            </div>
            <div className="flex items-center justify-end gap-3 mt-2">
              <button
                type="button"
                onClick={() => setDeleteTarget(null)}
                className="px-4 py-2.5 rounded-lg bg-surface-container-high text-on-surface font-label-lg text-label-lg hover:bg-surface-container transition-colors"
              >
                Cancel
              </button>
              <button
                type="button"
                onClick={handleConfirmDelete}
                className="px-4 py-2.5 rounded-lg bg-error text-on-error font-label-lg text-label-lg hover:opacity-95 shadow-sm transition-opacity flex items-center gap-2"
              >
                <span className="material-symbols-outlined text-base">delete_forever</span>
                Confirm Deletion
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Notification Toast */}
      {toast && (
        <div className="fixed bottom-6 right-6 z-50 bg-inverse-surface text-inverse-on-surface px-4 py-3 rounded-xl shadow-lg flex items-center gap-3">
          <span className="material-symbols-outlined text-primary-fixed-dim text-xl">{toast.icon}</span>
          <span className="font-body-md text-body-md">{toast.message}</span>
        </div>
      )}
    </div>
  );
}
