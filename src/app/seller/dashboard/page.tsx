"use client";

import React, { useState, useEffect, useCallback } from "react";
import { useRouter } from "next/navigation";
import {
  SellerLoadingScreen,
  SellerSidebar,
  SellerTopBar,
  type SellerCompany as Company,
  type SellerNotification,
  type SellerPerson,
} from "../_components/SellerShell";
import { CompanyProfileSection } from "../_components/CompanyProfileSection";
import { WorkerProfileSection } from "../_components/WorkerProfileSection";
import { useSellerT, type SellerT } from "@/app/_lib/seller-i18n";
import {
  resolveCompanyBenefits,
  sellerFeatureForView,
} from "@/app/_lib/seller-tier-access";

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

type TrackingEvent = {
  code: string;
  at: number;
  at_iso?: string;
  at_label?: string;
  description: string;
  location?: string | null;
};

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
  tracking_status?: string;
  tracking_events?: TrackingEvent[];
  has_label?: boolean;
  label_url?: string;
  shipment_provider?: string;
  shipment_mode?: string;
  fallback_reason?: string;
  can_book_label?: boolean;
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

type CarrierOption = {
  key: string;
  name: string;
  tracking_supported: boolean;
  api_configured: boolean;
  via_shipstation: boolean;
  managed: boolean;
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
  ai_demand_restricted?: boolean;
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

type TeamMember = {
  id: string;
  company_id: string;
  full_name: string;
  email: string;
  phone?: string;
  role: string;
  status: string;
  is_admin: boolean;
  permissions?: {
    inventory?: boolean;
    fulfillment?: boolean;
    analytics?: boolean;
  };
  permission_group?: string;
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
  ai_demand_restricted?: boolean;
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

function deltaLabel(value: number | null, tr: SellerT): string {
  if (value === null) return tr("No previous period data");
  const sign = value > 0 ? "+" : "";
  return tr("{value}% vs previous period", { value: `${sign}${value.toFixed(1)}` });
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
  const tr = useSellerT();
  if (
    series.length === 0 ||
    !series.some((point) => point.revenue > 0 || point.orders > 0)
  ) {
    return (
      <div className="h-64 flex items-center justify-center text-on-surface-variant font-body-md">
        {tr("No orders recorded for this period.")}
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
        aria-label={tr("Revenue and orders over the selected period")}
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
                <title>{`${point.label}: ${point.orders === 1 ? tr("1 order") : tr("{count} orders", { count: point.orders })}`}</title>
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

function AnalyticsTrendChart({
  series,
  showAiMatches = true,
}: {
  series: AnalyticsSeriesPoint[];
  showAiMatches?: boolean;
}) {
  const tr = useSellerT();
  if (
    series.length === 0 ||
    !series.some(
      (point) =>
        point.revenue > 0 ||
        (showAiMatches && point.ai_matches > 0) ||
        point.matched_orders > 0
    )
  ) {
    return (
      <div className="h-64 flex items-center justify-center text-on-surface-variant font-body-md">
        {tr("No orders or telemetry recorded for this period.")}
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

  const matchPoints = showAiMatches
    ? series.map((point, index) => {
        const x = padding.left + step * index + step / 2;
        const y = baseline - (point.ai_matches / maxMatches) * plotHeight;
        return { ...point, x, y };
      })
    : [];

  const matchLine = matchPoints
    .map((point, index) => `${index === 0 ? "M" : "L"} ${point.x} ${point.y}`)
    .join(" ");

  return (
    <div className="w-full overflow-x-auto">
      <svg
        viewBox={`0 0 ${width} ${height}`}
        className="w-full min-w-[620px] h-auto"
        role="img"
        aria-label={
          showAiMatches
            ? tr("Revenue and AI matches over the selected period")
            : tr("Revenue and orders over the selected period")
        }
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
                <title>
                  {showAiMatches
                    ? `${point.label}: ${tr("{revenue} revenue, {matches} AI matches, {views} product views", { revenue: formatCurrency(point.revenue), matches: point.ai_matches, views: point.product_views })}`
                    : `${point.label}: ${tr("{revenue} revenue, {views} product views", { revenue: formatCurrency(point.revenue), views: point.product_views })}`}
                </title>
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

        {showAiMatches && (
          <>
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
                <title>{`${point.label}: ${tr("{count} AI matches", { count: point.ai_matches })}`}</title>
              </circle>
            ))}
          </>
        )}
      </svg>
    </div>
  );
}

export default function SellerDashboardPage() {
  const tr = useSellerT();
  const router = useRouter();

  // Session state
  const [seller, setSeller] = useState<SellerPerson | null>(null);
  const [company, setCompany] = useState<Company | null>(null);
  const [isReady, setIsReady] = useState(false);
  const benefits = resolveCompanyBenefits(company);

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
  const [orderDetail, setOrderDetail] = useState<Order | null>(null);
  const [orderDetailRefreshing, setOrderDetailRefreshing] = useState(false);
  const [orderDetailError, setOrderDetailError] = useState("");
  const [labelLoadingId, setLabelLoadingId] = useState<string | null>(null);
  const [carrierCatalog, setCarrierCatalog] = useState<CarrierOption[]>([]);
  const [carrierMode, setCarrierMode] = useState<string>("mock");
  const [shipstationConfigured, setShipstationConfigured] = useState<boolean>(false);
  const [editFulfillmentChannel, setEditFulfillmentChannel] = useState<"hodowo_direct" | "self_ship">("hodowo_direct");
  const [editCarrier, setEditCarrier] = useState("");
  const [editTrackingNumber, setEditTrackingNumber] = useState("");
  const [editOrderStatus, setEditOrderStatus] = useState("Pending Dispatch");
  const [editExpectedDelivery, setEditExpectedDelivery] = useState("");
  const [editOrderNotes, setEditOrderNotes] = useState("");
  const [orderShippingSaving, setOrderShippingSaving] = useState(false);
  const [orderBookingLabel, setOrderBookingLabel] = useState(false);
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

  // Team approvals & roles management (company administrators only)
  const [teamMembers, setTeamMembers] = useState<TeamMember[]>([]);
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
  // eslint-disable-next-line react-hooks/set-state-in-effect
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

  // Refresh authoritative tier entitlements from the backend on load so a
  // cached localStorage session cannot keep stale benefits.
  useEffect(() => {
    if (!isReady) return;
    let cancelled = false;
    void (async () => {
      try {
        const res = await fetch("/api/sellers/entitlements", {
          cache: "no-store",
          headers: sellerAuthHeaders(),
        });
        if (!res.ok) {
          if (redirectIfUnauthorized(res.status)) return;
          return;
        }
        const data = (await res.json()) as {
          partner_tier?: number;
          commission_pct?: number;
          benefits?: Record<string, boolean>;
          features?: string[];
        };
        if (cancelled) return;
        setCompany((prev) => {
          if (!prev) return prev;
          const updated: Company = {
            ...prev,
            partner_tier: data.partner_tier ?? prev.partner_tier,
            commission_pct: data.commission_pct ?? prev.commission_pct,
            benefits: data.benefits ?? prev.benefits,
            features: data.features ?? prev.features,
          };
          try {
            const raw = window.localStorage.getItem("hodowo_seller_session");
            if (raw) {
              const parsed = JSON.parse(raw);
              parsed.company = updated;
              window.localStorage.setItem("hodowo_seller_session", JSON.stringify(parsed));
            }
          } catch {
            // ignore storage errors
          }
          return updated;
        });
      } catch {
        // Keep the cached session if the entitlements refresh fails.
      }
    })();
    return () => {
      cancelled = true;
    };
  }, [isReady]);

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
      showToast(tr("Could not reach backend inventory service."), "error");
    } finally {
      setIsLoading(false);
    }
  }, [showToast, tr]);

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
        setOrdersError(tr("Could not load orders from the seller service."));
      }
    } catch {
      setOrdersError(tr("Could not reach the order service."));
    } finally {
      setOrdersLoading(false);
    }
  }, [tr]);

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
        setOverviewError(tr("Could not load overview analytics."));
      }
    } catch {
      setOverview(null);
      setOverviewError(tr("Could not reach the analytics service."));
    } finally {
      setOverviewLoading(false);
    }
  }, [tr]);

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
          tr("Could not load live analytics from the seller service.")
        );
      } finally {
        setAnalyticsLoading(false);
      }
    },
    [tr]
  );

  const handleUpdateTier = useCallback(
    async (newTier: number) => {
      if (!company) return;
      const res = await fetch(
        `/api/sellers/companies/${encodeURIComponent(company.id)}/tier?tier=${encodeURIComponent(
          String(newTier)
        )}`,
        { method: "PATCH", headers: sellerAuthHeaders() }
      );
      const data = (await res.json().catch(() => null)) as {
        company?: Company;
        detail?: unknown;
      } | null;
      if (!res.ok) {
        if (redirectIfUnauthorized(res.status)) return;
        throw new Error(
          typeof data?.detail === "string" ? data.detail : "Tier update failed"
        );
      }

      const updatedCompany: Company = {
        ...company,
        ...(data?.company ?? { partner_tier: newTier }),
      };
      setCompany(updatedCompany);
      try {
        const raw = window.localStorage.getItem("hodowo_seller_session");
        if (raw) {
          const parsed = JSON.parse(raw);
          parsed.company = updatedCompany;
          window.localStorage.setItem("hodowo_seller_session", JSON.stringify(parsed));
        }
      } catch {
        // ignore storage errors
      }

      const nextBenefits = resolveCompanyBenefits(updatedCompany);
      if (!nextBenefits.overview) {
        setOverview(null);
        setOverviewError("");
        setOverviewLoading(false);
      }
      if (!nextBenefits.analytics) {
        setAnalytics(null);
        setAnalyticsError("");
        setAnalyticsLoading(false);
      }
      const activeFeature = sellerFeatureForView(activeNav);
      if (activeFeature && !nextBenefits[activeFeature]) {
        setActiveNav("inventory");
      }
    },
    [company, activeNav]
  );

  const fetchApprovals = useCallback(async () => {
    setApprovalsLoading(true);
    setApprovalsError("");
    try {
      const res = await fetch("/api/sellers/team", {
        cache: "no-store",
        headers: sellerAuthHeaders(),
      });
      if (!res.ok) throw new Error("Team request failed");
      const data = await res.json();
      setTeamMembers(Array.isArray(data.team) ? data.team : []);
      setApprovals(Array.isArray(data.pending) ? data.pending : []);
    } catch {
      setApprovals([]);
      setApprovalsError(tr("Could not load team members and access requests."));
    } finally {
      setApprovalsLoading(false);
    }
  }, [tr]);

  const handleUpdateTeamMember = useCallback(
    async (sellerId: string, updates: Partial<TeamMember>) => {
      try {
        const res = await fetch(`/api/sellers/team/${encodeURIComponent(sellerId)}`, {
          method: "PATCH",
          headers: { "Content-Type": "application/json", ...sellerAuthHeaders() },
          body: JSON.stringify(updates),
        });
        if (!res.ok) throw new Error("Update failed");
        const data = await res.json();
        setTeamMembers((prev) =>
          prev.map((m) => (m.id === sellerId ? { ...m, ...data.member } : m))
        );
        showToast(tr("Team member role & permissions updated."), "check_circle");
      } catch {
        showToast(tr("Could not update team member role/permissions."), "error");
      }
    },
    [showToast, tr]
  );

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
          action === "approve" ? tr("Seller access approved.") : tr("Seller request rejected."),
          action === "approve" ? "check_circle" : "block"
        );
      } catch {
        showToast(tr("Could not update the seller request."), "error");
      }
    },
    [showToast, tr]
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
        err instanceof Error ? err.message : tr("Could not load companies awaiting review.")
      );
    } finally {
      setCompanyReviewsLoading(false);
    }
  }, [tr]);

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
            typeof detail === "string" ? detail : tr("Could not update the company review.")
          );
        }
        setCompanyReviews((prev) => prev.filter((row) => row.id !== companyId));
        showToast(
          action === "approve"
            ? tr("Company verified and sellers activated.")
            : tr("Company registration rejected."),
          action === "approve" ? "verified" : "block"
        );
      } catch (err) {
        showToast(
          err instanceof Error ? err.message : tr("Could not update the company review."),
          "error"
        );
      } finally {
        setCompanyReviewBusyId(null);
      }
    },
    [showToast, tr]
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
            typeof detail === "string" ? detail : tr("Could not send the invitation.")
          );
        }
        setInviteMessage(
          data?.email_sent
            ? tr("Invitation sent to {email}.", { email: inviteEmail.trim() })
            : tr("Invitation recorded for {email}. The colleague can now register with that email.", { email: inviteEmail.trim() })
        );
        setInviteEmail("");
        setInviteName("");
      } catch (err) {
        setInviteMessage(err instanceof Error ? err.message : tr("Could not send the invitation."));
      } finally {
        setInviteSubmitting(false);
      }
    },
    [inviteEmail, inviteName, tr]
  );

  // Fetch supported carriers & ShipStation status
  const fetchCarriers = useCallback(
    async (companyId: string) => {
      try {
        const res = await fetch(
          `/api/sellers/carriers?company_id=${encodeURIComponent(companyId)}`,
          { cache: "no-store", headers: sellerAuthHeaders() }
        );
        if (!res.ok) return;
        const data = await res.json();
        if (Array.isArray(data.carriers)) {
          setCarrierCatalog(data.carriers as CarrierOption[]);
        }
        if (typeof data.mode === "string") setCarrierMode(data.mode);
        setShipstationConfigured(Boolean(data.shipstation_configured));
      } catch {
        // Fallback options remain selectable if the endpoint is unavailable.
      }
    },
    []
  );

  // eslint-disable-next-line react-hooks/set-state-in-effect
  useEffect(() => {
    if (isReady && company) {
      fetchProducts(company.id);
      fetchOrders(company.id);
      if (benefits.overview) {
        void fetchOverview(company.id, "30d");
      } else {
        setOverview(null);
        setOverviewError("");
        setOverviewLoading(false);
      }
      void fetchCarriers(company.id);
    }
  }, [isReady, company, benefits.overview, fetchProducts, fetchOrders, fetchOverview, fetchCarriers]);

  // eslint-disable-next-line react-hooks/set-state-in-effect
  useEffect(() => {
    if (!isReady || activeNav !== "approvals" || !seller?.is_admin) return;
    void fetchApprovals();
  }, [isReady, activeNav, seller?.is_admin, fetchApprovals]);

  // eslint-disable-next-line react-hooks/set-state-in-effect
  useEffect(() => {
    if (!isReady || activeNav !== "company-review" || !seller?.is_platform_admin) return;
    void fetchCompanyReviews();
  }, [isReady, activeNav, seller?.is_platform_admin, fetchCompanyReviews]);

  // eslint-disable-next-line react-hooks/set-state-in-effect
  useEffect(() => {
    if (!isReady || !company || activeNav !== "analytics") return;
    if (!benefits.analytics) {
      setAnalytics(null);
      setAnalyticsError("");
      setAnalyticsLoading(false);
      return;
    }
    const handle = window.setTimeout(() => {
      void fetchAnalytics(company.id, analyticsRange);
    }, 0);
    return () => window.clearTimeout(handle);
  }, [isReady, company, activeNav, analyticsRange, fetchAnalytics, benefits.analytics]);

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
          showToast(tr("Product updated in catalog."));
        } else {
          showToast(tr("Failed to update product."), "error");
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
          showToast(tr("New product added to active catalog."));
        } else {
          showToast(tr("Failed to add product."), "error");
        }
      }
    } catch {
      showToast(tr("Backend connection error."), "error");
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
            ? tr("Listing {sku} paused.", { sku: product.sku })
            : tr("Listing {sku} reactivated.", { sku: product.sku })
        );
      }
    } catch {
      showToast(tr("Failed to update listing status."), "error");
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
        showToast(tr("Product successfully removed from active catalog."), "delete");
      }
    } catch {
      showToast(tr("Failed to remove product."), "error");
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
        showToast(tr("Removed {count} products from catalog.", { count }), "delete");
      }
    } catch {
      showToast(tr("Batch delete failed."), "error");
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
        showToast(tr("Paused {count} selected listings.", { count }));
      }
    } catch {
      showToast(tr("Batch pause failed."), "error");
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
    showToast(tr("Exported inventory CSV."));
  };

  // Export the live overview report
  const handleExportOverviewCsv = () => {
    if (!overview) {
      showToast(tr("Overview analytics are still loading."), "error");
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
      ...(benefits.ai_diagnostic_demand && !overview.ai_demand_restricted
        ? [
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
          ]
        : []),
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
    showToast(tr("Exported overview CSV."));
  };

  // Export the current order view (filters included) as a CSV file.
  const handleExportOrdersCsv = () => {
    if (filteredOrders.length === 0) {
      showToast(tr("There are no orders in this view to export."), "error");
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
    showToast(tr("Exported {count} orders to CSV.", { count: filteredOrders.length }));
  };

  // Print 4x6 shipping labels for the selected orders (or a single row).
  const handlePrintLabels = (explicitIds?: string[]) => {
    const ids = explicitIds && explicitIds.length > 0 ? explicitIds : selectedOrderIds;
    const labelOrders = orders.filter((order) => ids.includes(order.id));
    if (labelOrders.length === 0) {
      showToast(tr("Select at least one order to print its label."), "error");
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
      showToast(tr("Allow pop-ups in your browser to print labels."), "error");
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
      labelOrders.length === 1
        ? tr("Prepared 1 shipping label.")
        : tr("Prepared {count} shipping labels.", { count: labelOrders.length }),
      "print"
    );
  };

  const syncOrderDetailForm = (order: Order) => {
    setEditFulfillmentChannel(order.fulfillment_channel === "self_ship" ? "self_ship" : "hodowo_direct");
    setEditCarrier(order.carrier || "");
    setEditTrackingNumber(order.tracking_number || "");
    setEditOrderStatus(order.status || "Pending Dispatch");
    setEditExpectedDelivery(order.expected_delivery || "");
    setEditOrderNotes(order.notes || "");
  };

  // Open an order manifest and refresh its carrier tracking timeline.
  const handleOpenOrderDetail = async (order: Order) => {
    setOrderDetail(order);
    syncOrderDetailForm(order);
    setOrderDetailError("");
    if (!company) return;
    setOrderDetailRefreshing(true);
    try {
      const res = await fetch(
        `/api/sellers/orders/${encodeURIComponent(order.id)}?company_id=${encodeURIComponent(company.id)}`,
        { cache: "no-store", headers: sellerAuthHeaders() }
      );
      if (!res.ok) {
        if (redirectIfUnauthorized(res.status)) return;
        throw new Error("Order detail failed");
      }
      const data = await res.json();
      const fresh = data.order as Order | undefined;
      if (fresh) {
        setOrderDetail(fresh);
        syncOrderDetailForm(fresh);
        setOrders((current) =>
          current.map((item) => (item.id === fresh.id ? { ...item, ...fresh } : item))
        );
      }
    } catch {
      setOrderDetailError(tr("Could not refresh tracking. Showing the last known status."));
    } finally {
      setOrderDetailRefreshing(false);
    }
  };

  const refreshOrderAfterResponse = async (
    response: Response,
    companyId: string,
    failureMessage: string
  ): Promise<boolean> => {
    if (!response.ok) {
      if (redirectIfUnauthorized(response.status)) return false;
      throw new Error(failureMessage);
    }

    const data = await response.json();
    const updated = data.order as Order | undefined;
    if (updated) {
      setOrderDetail(updated);
      syncOrderDetailForm(updated);
      setOrders((current) =>
        current.map((item) => (item.id === updated.id ? { ...item, ...updated } : item))
      );
    }
    await fetchOrders(companyId);
    void fetchOverview(companyId, overviewRange);
    return true;
  };

  // Save seller transport choice (HoDoWo managed vs self-ship carrier), tracking & status.
  const handleSaveOrderShipping = async () => {
    if (!company || !orderDetail) return;
    setOrderShippingSaving(true);
    setOrderDetailError("");
    try {
      const payload: Record<string, string> = {
        status: editOrderStatus,
        fulfillment_channel: editFulfillmentChannel,
      };
      if (editCarrier.trim()) payload.carrier = editCarrier.trim();
      if (editTrackingNumber.trim()) payload.tracking_number = editTrackingNumber.trim();
      if (editExpectedDelivery.trim()) payload.expected_delivery = editExpectedDelivery.trim();
      if (editOrderNotes.trim()) payload.notes = editOrderNotes.trim();

      const res = await fetch(
        `/api/sellers/orders/${encodeURIComponent(orderDetail.id)}?company_id=${encodeURIComponent(company.id)}`,
        {
          method: "PATCH",
          headers: { "Content-Type": "application/json", ...sellerAuthHeaders() },
          body: JSON.stringify(payload),
        }
      );
      if (!(await refreshOrderAfterResponse(res, company.id, "Order shipping update failed"))) return;
      showToast(tr("Shipping details saved for {id}.", { id: orderDetail.id }), "local_shipping");
    } catch {
      setOrderDetailError(tr("Could not save shipping settings. Please try again."));
    } finally {
      setOrderShippingSaving(false);
    }
  };

  // Book or regenerate a shipping label via ShipStation (or selected carrier).
  const handleBookOrderLabel = async () => {
    if (!company || !orderDetail) return;
    setOrderBookingLabel(true);
    setOrderDetailError("");
    try {
      const body: Record<string, string> = { service: "standard" };
      if (editFulfillmentChannel === "self_ship" && editCarrier.trim()) {
        body.carrier = editCarrier.trim();
      }
      const res = await fetch(
        `/api/sellers/orders/${encodeURIComponent(orderDetail.id)}/book-label?company_id=${encodeURIComponent(company.id)}`,
        {
          method: "POST",
          headers: { "Content-Type": "application/json", ...sellerAuthHeaders() },
          body: JSON.stringify(body),
        }
      );
      if (!(await refreshOrderAfterResponse(res, company.id, "Label booking failed"))) return;
      showToast(
        tr("Shipping label booked for {id}.", { id: orderDetail.id }),
        "confirmation_number"
      );
    } catch {
      setOrderDetailError(tr("Could not book the shipping label. Please try again."));
    } finally {
      setOrderBookingLabel(false);
    }
  };

  // Download the carrier label when the backend has one; otherwise print the test label.
  const handleOrderLabel = async (order: Order, format: "pdf" | "png" = "pdf") => {
    if (!company) return;
    if (!order.has_label && !order.label_url) {
      handlePrintLabels([order.id]);
      return;
    }
    setLabelLoadingId(order.id);
    try {
      const res = await fetch(
        `/api/sellers/orders/${encodeURIComponent(order.id)}/label?company_id=${encodeURIComponent(
          company.id
        )}&file_format=${format}`,
        { headers: sellerAuthHeaders() }
      );
      if (!res.ok) {
        if (redirectIfUnauthorized(res.status)) return;
        if (res.status === 409) {
          handlePrintLabels([order.id]);
          return;
        }
        throw new Error("Label download failed");
      }
      const blob = await res.blob();
      const url = URL.createObjectURL(blob);
      const link = document.createElement("a");
      link.href = url;
      link.setAttribute("download", `label-${order.id}.${format}`);
      document.body.appendChild(link);
      link.click();
      document.body.removeChild(link);
      window.setTimeout(() => URL.revokeObjectURL(url), 1500);
      showToast(tr("Downloaded shipping label for {id}.", { id: order.id }), "download");
    } catch {
      showToast(tr("Could not download the shipping label."), "error");
    } finally {
      setLabelLoadingId(null);
    }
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
      showToast(tr("Order {id} marked as {status}.", { id: orderId, status: tr(formatOrderStatus(status)) }));
    } catch {
      showToast(tr("Could not update the order status."), "error");
    } finally {
      setOrderActionId(null);
    }
  };

  // Download the live analytics view as a PDF via the browser print dialog
  const handleDownloadReport = () => {
    showToast(
      tr("Opening the print dialog. Choose \"Save as PDF\" to download the report."),
      "picture_as_pdf"
    );
    window.setTimeout(() => window.print(), 60);
  };

  if (!isReady || !seller || !company) {
    return <SellerLoadingScreen message={tr("Loading Seller Central...")} />;
  }

  const aiDemandAllowed =
    benefits.ai_diagnostic_demand && analytics?.ai_demand_restricted !== true;
  const pendingDispatch = orderSummary.counts.pending;
  const notifications: SellerNotification[] = [];
  if (pendingDispatch > 0) {
    notifications.push({
      id: `pending-dispatch-${pendingDispatch}`,
      icon: "local_shipping",
      tone: "warning",
      title: tr("Orders waiting for dispatch"),
      body:
        pendingDispatch === 1
          ? tr("1 order is ready to be shipped.")
          : tr("{count} orders are ready to be shipped.", { count: pendingDispatch }),
      onSelect: () => {
        setOrderStatusFilter("pending");
        setActiveNav("orders");
      },
    });
  }
  if (kpis.out_of_stock_count > 0) {
    notifications.push({
      id: `out-of-stock-${kpis.out_of_stock_count}`,
      icon: "production_quantity_limits",
      tone: "error",
      title: tr("Out of Stock"),
      body:
        kpis.out_of_stock_count === 1
          ? tr("1 listing has no units left.")
          : tr("{count} listings have no units left.", { count: kpis.out_of_stock_count }),
      onSelect: () => {
        setStatusFilter("Out of Stock");
        setActiveNav("inventory");
      },
    });
  }
  if (kpis.low_stock_count > 0) {
    notifications.push({
      id: `low-stock-${kpis.low_stock_count}`,
      icon: "inventory",
      tone: "warning",
      title: tr("Low Stock Alerts"),
      body:
        kpis.low_stock_count === 1
          ? tr("1 listing is at or below 10 units.")
          : tr("{count} listings are at or below 10 units.", { count: kpis.low_stock_count }),
      onSelect: () => {
        setStatusFilter("Low Stock");
        setActiveNav("inventory");
      },
    });
  }
  const draftCount = kpis.draft_count ?? 0;
  if (draftCount > 0) {
    notifications.push({
      id: `drafts-${draftCount}`,
      icon: "edit_note",
      tone: "info",
      title: tr("Drafts"),
      body:
        draftCount === 1
          ? tr("1 product draft is not published yet.")
          : tr("{count} product drafts are not published yet.", { count: draftCount }),
      onSelect: () => {
        setStatusFilter("Draft");
        setActiveNav("inventory");
      },
    });
  }
  if (seller.is_admin && approvals.length > 0) {
    notifications.push({
      id: `approvals-${approvals.map((item) => item.id).join(",")}`,
      icon: "group_add",
      tone: "info",
      title: tr("Team Access Requests"),
      body:
        approvals.length === 1
          ? tr("1 colleague is waiting for approval.")
          : tr("{count} colleagues are waiting for approval.", { count: approvals.length }),
      onSelect: () => setActiveNav("approvals"),
    });
  }
  notifications.push({
    id: "system-status",
    icon: "check_circle",
    tone: "success",
    title: tr("System status"),
    body: tr("All telemetry feeds & warehouse nodes online."),
  });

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
          notifications={notifications}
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
              onUpdateTier={handleUpdateTier}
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
                    {tr("Product Inventory & Catalog")}
                  </h1>
                  <p className="font-body-md text-body-md text-on-surface-variant mt-1">
                    {tr("Manage your active OEM parts, brand-new appliances, stock levels, and store listings.")}
                  </p>
                </div>

                {/* Top Action Buttons */}
                <div className="flex items-center gap-2.5 flex-wrap">
                  <button
                    type="button"
                    onClick={handleExportCsv}
                    className="inline-flex items-center gap-2 px-3.5 py-2.5 rounded-lg bg-surface-container-lowest text-on-surface hover:bg-surface-container-high transition-colors shadow-sm font-label-lg text-label-lg"
                  >
                    <span translate="no" className="material-symbols-outlined text-lg text-secondary">download</span>
                    {tr("Export CSV")}
                  </button>
                  <button
                    type="button"
                    onClick={() => toggleSelectAll(!allVisibleSelected)}
                    className="inline-flex items-center gap-2 px-3.5 py-2.5 rounded-lg bg-surface-container-lowest text-on-surface hover:bg-surface-container-high transition-colors shadow-sm font-label-lg text-label-lg"
                  >
                    <span translate="no" className="material-symbols-outlined text-lg text-secondary">edit_note</span>
                    {tr("Bulk Edit")}
                  </button>
                  <button
                    type="button"
                    onClick={() => router.push("/seller/add-product")}
                    className="inline-flex items-center gap-2 px-4 py-2.5 rounded-lg bg-primary text-on-primary hover:bg-primary-container transition-all shadow-md hover:shadow-lg font-label-lg text-label-lg"
                  >
                    <span translate="no" className="material-symbols-outlined text-lg">add_circle</span>
                    {tr("Add New Product")}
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
                        {tr("Total Active Listings")}
                      </span>
                      <span className="font-display-lg text-display-lg text-on-surface mt-1 tracking-tight">
                        {kpis.total_listings}
                      </span>
                    </div>
                    <div className="w-11 h-11 rounded-xl bg-secondary-container flex items-center justify-center text-primary">
                      <span translate="no" className="material-symbols-outlined text-2xl">inventory_2</span>
                    </div>
                  </div>
                  <div className="flex items-center gap-2 mt-4 pt-3 bg-surface-container-low/50 -mx-5 -mb-5 px-5 py-2.5 rounded-b-xl">
                    <span translate="no" className="material-symbols-outlined text-primary text-base">trending_up</span>
                    <span className="font-label-sm text-label-sm text-primary">
                      {kpis.active_count} {tr("active listings")}
                    </span>
                    <span className="text-on-surface-variant text-label-sm ml-auto font-body-sm">{tr("Live Sync")}</span>
                  </div>
                </div>

                {/* KPI 2 */}
                <div className="p-5 rounded-xl bg-surface-container-lowest shadow-sm flex flex-col justify-between hover:shadow-md transition-shadow">
                  <div className="flex items-start justify-between">
                    <div className="flex flex-col">
                      <span className="font-label-md text-label-md text-on-surface-variant uppercase tracking-wider">
                        {tr("Total Units in Stock")}
                      </span>
                      <span className="font-display-lg text-display-lg text-on-surface mt-1 tracking-tight">
                        {kpis.total_stock_units.toLocaleString()}
                      </span>
                    </div>
                    <div className="w-11 h-11 rounded-xl bg-surface-container-high flex items-center justify-center text-on-surface">
                      <span translate="no" className="material-symbols-outlined text-2xl">precision_manufacturing</span>
                    </div>
                  </div>
                  <div className="flex items-center gap-2 mt-4 pt-3 bg-surface-container-low/50 -mx-5 -mb-5 px-5 py-2.5 rounded-b-xl">
                    <span translate="no" className="material-symbols-outlined text-on-tertiary-container text-base">warning</span>
                    <span className="font-label-sm text-label-sm text-on-tertiary-container">
                      {kpis.low_stock_count} {kpis.low_stock_count === 1 ? tr("item") : tr("items")} {tr("below threshold")}
                    </span>
                    <span className="text-on-surface-variant text-label-sm ml-auto font-body-sm">{tr("Restock ready")}</span>
                  </div>
                </div>

                {/* KPI 3 */}
                <div className="p-5 rounded-xl bg-surface-container-lowest shadow-sm flex flex-col justify-between hover:shadow-md transition-shadow">
                  <div className="flex items-start justify-between">
                    <div className="flex flex-col">
                      <span className="font-label-md text-label-md text-on-surface-variant uppercase tracking-wider">
                        {tr("Order Sales Volume")}
                      </span>
                      <span className="font-display-lg text-display-lg text-on-surface mt-1 tracking-tight">
                        ${kpis.monthly_sales.toLocaleString(undefined, { minimumFractionDigits: 2, maximumFractionDigits: 2 })}
                      </span>
                    </div>
                    <div className="w-11 h-11 rounded-xl bg-primary-fixed flex items-center justify-center text-primary">
                      <span translate="no" className="material-symbols-outlined text-2xl">payments</span>
                    </div>
                  </div>
                  <div className="flex items-center gap-2 mt-4 pt-3 bg-surface-container-low/50 -mx-5 -mb-5 px-5 py-2.5 rounded-b-xl">
                    <span translate="no" className="material-symbols-outlined text-primary text-base">shopping_bag</span>
                    <span className="font-label-sm text-label-sm text-primary">
                      {kpis.order_count ?? orders.length} {(kpis.order_count ?? orders.length) === 1 ? tr("order") : tr("orders")} ({kpis.pending_orders_count ?? 0} {tr("pending)")}
                    </span>
                    <span className="text-on-surface-variant text-label-sm ml-auto font-body-sm">
                      {company.legal_name.split(" ")[0]} {tr("Store")}
                    </span>
                  </div>
                </div>

                {/* KPI 4 */}
                <div className="p-5 rounded-xl bg-surface-container-lowest shadow-sm flex flex-col justify-between hover:shadow-md transition-shadow">
                  <div className="flex items-start justify-between">
                    <div className="flex flex-col">
                      <span className="font-label-md text-label-md text-on-surface-variant uppercase tracking-wider">
                        {tr("Store Quality & Rating")}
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
                      <span translate="no" className="material-symbols-outlined text-2xl">verified_user</span>
                    </div>
                  </div>
                  <div className="flex items-center gap-2 mt-4 pt-3 bg-surface-container-low/50 -mx-5 -mb-5 px-5 py-2.5 rounded-b-xl">
                    <span translate="no" className="material-symbols-outlined text-secondary text-base">reviews</span>
                    <span className="font-label-sm text-label-sm text-on-surface-variant">
                      {kpis.review_count > 0
                        ? kpis.review_count === 1
                          ? tr("1 verified buyer review")
                          : tr("{count} verified buyer reviews", { count: kpis.review_count.toLocaleString() })
                        : tr("No buyer reviews yet")}
                    </span>
                    <span className="font-label-sm text-label-sm text-primary ml-auto font-semibold">
                      {tr("Tier")} {company.partner_tier}
                    </span>
                  </div>
                </div>
              </div>

              {/* Search, Filter & Quick Action Bar */}
              <div className="p-4 rounded-xl bg-surface-container-lowest shadow-sm mb-6 flex flex-col gap-4">
                <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4">
                  {/* Search SKU Input */}
                  <div className="relative flex-1 min-w-[280px]">
                    <span translate="no" className="material-symbols-outlined absolute left-3.5 top-3 text-secondary text-xl">
                      search
                    </span>
                    <input
                      className="w-full pl-11 pr-10 py-2.5 bg-surface-container-low rounded-lg font-body-md text-body-md text-on-surface placeholder:text-on-surface-variant focus:outline-none focus:ring-2 focus:ring-primary transition-all"
                      id="product-search-input"
                      placeholder={tr("Search SKU, product title, or appliance model compatibility...")}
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
                        <span translate="no" className="material-symbols-outlined text-lg">close</span>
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
                      <option value="All Categories">{tr("All Categories")}</option>
                      {categories.map((cat) => (
                        <option key={cat} value={cat}>
                          {tr(cat)}
                        </option>
                      ))}
                    </select>

                    <select
                      value={selectedCondition}
                      onChange={(e) => setSelectedCondition(e.target.value)}
                      className="px-3 py-2 bg-surface-container-low text-on-surface rounded-lg font-label-md text-label-md hover:bg-surface-container-high transition-colors focus:outline-none cursor-pointer"
                    >
                      <option value="All Conditions">{tr("All Conditions")}</option>
                      {conditions.map((cond) => (
                        <option key={cond} value={cond}>
                          {tr(cond)}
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
                      <option value="recent">{tr("Sort: Recently Added")}</option>
                      <option value="price-asc">{tr("Price: Low to High")}</option>
                      <option value="price-desc">{tr("Price: High to Low")}</option>
                      <option value="stock-asc">{tr("Stock: Low to High")}</option>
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
                    <span>{tr("All Items")}</span>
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
                    <span>{tr("Active")}</span>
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
                    <span>{tr("Drafts")}</span>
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
                    <span>{tr("Low Stock")}</span>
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
                    <span>{tr("Out of Stock")}</span>
                    <span className="text-[11px] font-normal">({kpis.out_of_stock_count})</span>
                  </button>
                  <div className="ml-auto text-on-surface-variant text-label-sm font-label-sm hidden sm:flex items-center gap-2">
                    <span translate="no" className="material-symbols-outlined text-sm">schedule</span>
                    <span>{tr("Live Backend Sync")}</span>
                  </div>
                </div>
              </div>

              {/* Interactive Products Table Container */}
              <div className="rounded-xl bg-surface-container-lowest shadow-sm overflow-hidden flex flex-col">
                {/* Selected Items Banner */}
                {selectedIds.length > 0 && (
                  <div className="px-6 py-3 bg-secondary-container text-on-secondary-fixed flex items-center justify-between">
                    <div className="flex items-center gap-3">
                      <span translate="no" className="material-symbols-outlined text-primary text-xl">check_box</span>
                      <span className="font-label-md text-label-md">
                        {selectedIds.length === 1 ? tr("1 item selected") : tr("{count} items selected", { count: selectedIds.length })}
                      </span>
                    </div>
                    <div className="flex items-center gap-2">
                      <button
                        type="button"
                        onClick={handleBatchPause}
                        className="px-3 py-1 bg-surface-container-lowest text-on-surface rounded-lg font-label-sm text-label-sm hover:bg-surface-container shadow-xs"
                      >
                        {tr("Pause All")}
                      </button>
                      <button
                        type="button"
                        onClick={handleBatchDelete}
                        className="px-3 py-1 bg-error text-on-error rounded-lg font-label-sm text-label-sm hover:opacity-95 shadow-xs flex items-center gap-1"
                      >
                        <span translate="no" className="material-symbols-outlined text-sm">delete</span>
                        {tr("Delete Selected")}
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
                        <th className="py-3.5 px-4 min-w-[280px]">{tr("Product / Part Details")}</th>
                        <th className="py-3.5 px-4 min-w-[180px]">{tr("Appliance Compatibility")}</th>
                        <th className="py-3.5 px-4">{tr("Condition")}</th>
                        <th className="py-3.5 px-4">{tr("Unit Price")}</th>
                        <th className="py-3.5 px-4 min-w-[130px]">{tr("Stock Level")}</th>
                        <th className="py-3.5 px-4 text-center">{tr("Sales")}</th>
                        <th className="py-3.5 px-4 text-right pr-6">{tr("Quick Actions")}</th>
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
                                          {tr("PAUSED")}
                                        </span>
                                      )}
                                    </div>
                                    <span className="font-title-md text-title-md text-on-surface truncate group-hover:text-primary transition-colors mt-0.5">
                                      {product.title}
                                    </span>
                                    <span className="text-on-surface-variant text-[11px]">
                                      {tr("Category:")} {tr(product.category)}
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
                                  <span translate="no" className="material-symbols-outlined text-xs">verified</span>
                                  {tr(product.condition)}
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
                                        ? tr("Draft (Step 1)")
                                        : isLowStock
                                        ? tr("{count} left (Low)", { count: product.stock })
                                        : tr("{count} in stock", { count: product.stock })}
                                    </span>
                                    <span className="text-[10px] text-on-surface-variant">
                                      {product.warehouse_note}
                                    </span>
                                  </div>
                                </div>
                              </td>
                              <td className="py-4 px-4 text-center">
                                <span className="font-label-md text-label-md text-on-surface">
                                  {tr("{count} sold", { count: product.sales })}
                                </span>
                              </td>
                              <td className="py-4 px-4 text-right pr-6">
                                <div className="flex items-center justify-end gap-1">
                                  <button
                                    type="button"
                                    onClick={() => openEditModal(product)}
                                    className="p-2 rounded-lg text-secondary hover:text-on-surface hover:bg-surface-container transition-colors"
                                    title={tr("Edit Product")}
                                  >
                                    <span translate="no" className="material-symbols-outlined text-lg">edit</span>
                                  </button>
                                  <button
                                    type="button"
                                    onClick={() => handleTogglePause(product)}
                                    className="p-2 rounded-lg text-secondary hover:text-on-surface hover:bg-surface-container transition-colors"
                                    title={isPaused ? tr("Resume Listing") : tr("Pause Listing")}
                                  >
                                    <span translate="no" className="material-symbols-outlined text-lg">
                                      {isPaused ? "play_circle" : "pause_circle"}
                                    </span>
                                  </button>
                                  <button
                                    type="button"
                                    onClick={() => setDeleteTarget(product)}
                                    className="p-2 rounded-lg text-error hover:bg-error-container hover:text-on-error-container transition-colors"
                                    title={tr("Remove Product")}
                                  >
                                    <span translate="no" className="material-symbols-outlined text-lg">delete</span>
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
                      <span translate="no" className="material-symbols-outlined text-3xl">search_off</span>
                    </div>
                    <p className="font-headline-md text-headline-md text-on-surface">
                      {tr("No products match your search")}
                    </p>
                    <p className="font-body-md text-body-md text-on-surface-variant max-w-sm mt-1">
                      {tr("Try modifying your query or reset the applied filters to see all catalog parts.")}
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
                      {tr("Reset Search Filters")}
                    </button>
                  </div>
                )}

                {/* Table Footer */}
                <div className="px-6 py-4 bg-surface-container-low flex flex-col sm:flex-row items-center justify-between gap-4">
                  <div className="flex items-center gap-3">
                    <span className="font-body-sm text-body-sm text-on-surface-variant">
                      {tr("Showing")} <span className="font-semibold text-on-surface">{visibleProducts.length > 0 ? 1 : 0}</span> {tr("to")}{" "}
                      <span className="font-semibold text-on-surface">{visibleProducts.length}</span> {tr("of")}{" "}
                      <span className="font-semibold text-on-surface">{filteredProducts.length}</span> {tr("products")}
                    </span>
                    <div className="h-4 w-px bg-outline-variant hidden sm:block" />
                    <div className="flex items-center gap-2">
                      <span className="font-body-sm text-body-sm text-on-surface-variant">{tr("Rows:")}</span>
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
            !benefits.overview ? (
              <div className="bg-surface-container-lowest border border-amber-300 rounded-xl p-10 text-center max-w-2xl mx-auto my-12 shadow-sm space-y-4">
                <div className="w-16 h-16 rounded-full bg-amber-100 text-amber-700 flex items-center justify-center mx-auto">
                  <span translate="no" className="material-symbols-outlined text-3xl">lock</span>
                </div>
                <h3 className="text-2xl font-bold text-on-surface">{tr("Overview Restricted in Tier 3 / Standard")}</h3>
                <p className="text-on-surface-variant text-sm max-w-md mx-auto">
                  {tr("Overview analytics and sales metrics are restricted for Tier 3 / Standard sellers ($29/mo). Upgrade to Tier 2 ($79/mo) or Tier 1 ($199/mo) to unlock these features.")}
                </p>
                <div className="pt-4 flex justify-center gap-4">
                  <button
                    type="button"
                    onClick={() => setActiveNav("inventory")}
                    className="px-6 py-2.5 bg-surface-container-high hover:bg-surface-container-highest text-on-surface font-semibold rounded-lg transition-colors"
                  >
                    {tr("Go to Inventory")}
                  </button>
                  <button
                    type="button"
                    onClick={() => setActiveNav("company-profile")}
                    className="px-6 py-2.5 bg-primary hover:bg-primary-container text-on-primary font-semibold rounded-lg shadow-sm transition-colors"
                  >
                    {tr("View Partner Tiers & Upgrade")}
                  </button>
                </div>
              </div>
            ) : (
            <div className="flex flex-col gap-6">
              <div className="flex flex-col xl:flex-row xl:items-end xl:justify-between gap-4">
                <div>
                  <p className="font-label-md text-label-md text-secondary uppercase tracking-wider">
                    {tr("Seller Overview")}
                  </p>
                  <h1 className="font-headline-lg text-headline-lg text-on-surface tracking-tight mt-1">
                    {tr("Store Performance")}
                  </h1>
                  <p className="font-body-md text-body-md text-on-surface-variant mt-1">
                    {company.legal_name} · {company.warehouse_location} {tr("· Live data from the seller service")}
                  </p>
                </div>
                <div className="flex items-center gap-2.5 flex-wrap">
                  <label className="inline-flex items-center gap-2 px-3.5 py-2.5 rounded-lg bg-surface-container-lowest text-on-surface shadow-sm font-label-lg text-label-lg">
                    <span translate="no" className="material-symbols-outlined text-lg text-secondary">
                      calendar_month
                    </span>
                    <span className="sr-only">{tr("Reporting period")}</span>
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
                          {tr(option.label)}
                        </option>
                      ))}
                    </select>
                  </label>
                  <button
                    type="button"
                    onClick={handleExportOverviewCsv}
                    className="inline-flex items-center gap-2 px-4 py-2.5 rounded-lg bg-primary text-on-primary hover:bg-primary-container transition-all shadow-md hover:shadow-lg font-label-lg text-label-lg"
                  >
                    <span translate="no" className="material-symbols-outlined text-lg">download</span>
                    {tr("Export")}
                  </button>
                  {overviewLoading && overview && (
                    <span translate="no" className="material-symbols-outlined animate-spin text-secondary">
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
                    <span translate="no" className="material-symbols-outlined text-2xl">cloud_off</span>
                  </div>
                  <h2 className="font-title-lg text-title-lg text-on-surface">
                    {tr("Overview analytics unavailable")}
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
                    {tr("Retry")}
                  </button>
                </div>
              ) : overview ? (
                <>
                  <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-5">
                    <div className="p-5 rounded-xl bg-surface-container-lowest shadow-sm flex flex-col justify-between hover:shadow-md transition-shadow">
                      <div className="flex items-start justify-between">
                        <div className="flex flex-col">
                          <span className="font-label-md text-label-md text-on-surface-variant uppercase tracking-wider">
                            {tr("Total Revenue")}
                          </span>
                          <span className="font-display-lg text-display-lg text-on-surface mt-1 tracking-tight">
                            {formatCurrency(overview.kpis.revenue)}
                          </span>
                        </div>
                        <div className="w-11 h-11 rounded-xl bg-primary-fixed flex items-center justify-center text-primary">
                          <span translate="no" className="material-symbols-outlined text-2xl">payments</span>
                        </div>
                      </div>
                      <div className="flex items-center gap-2 mt-4 pt-3 bg-surface-container-low/50 -mx-5 -mb-5 px-5 py-2.5 rounded-b-xl">
                        <span translate="no"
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
                          {deltaLabel(overview.kpis.revenue_delta_pct, tr)}
                        </span>
                        <span className="text-on-surface-variant text-label-sm ml-auto font-body-sm">
                          {tr("Avg.")} {formatCurrency(overview.kpis.average_order_value)}
                        </span>
                      </div>
                    </div>

                    <div className="p-5 rounded-xl bg-surface-container-lowest shadow-sm flex flex-col justify-between hover:shadow-md transition-shadow">
                      <div className="flex items-start justify-between">
                        <div className="flex flex-col">
                          <span className="font-label-md text-label-md text-on-surface-variant uppercase tracking-wider">
                            {tr("Orders")}
                          </span>
                          <span className="font-display-lg text-display-lg text-on-surface mt-1 tracking-tight">
                            {overview.kpis.orders.toLocaleString()}
                          </span>
                        </div>
                        <div className="w-11 h-11 rounded-xl bg-secondary-container flex items-center justify-center text-primary">
                          <span translate="no" className="material-symbols-outlined text-2xl">receipt_long</span>
                        </div>
                      </div>
                      <div className="flex items-center gap-2 mt-4 pt-3 bg-surface-container-low/50 -mx-5 -mb-5 px-5 py-2.5 rounded-b-xl">
                        <span translate="no" className="material-symbols-outlined text-on-tertiary-container text-base">
                          pending_actions
                        </span>
                        <span className="font-label-sm text-label-sm text-on-tertiary-container">
                          {overview.kpis.pending_orders} {tr("pending dispatch")}
                        </span>
                        <span className="text-on-surface-variant text-label-sm ml-auto font-body-sm">
                          {deltaLabel(overview.kpis.orders_delta_pct, tr)}
                        </span>
                      </div>
                    </div>

                    <div className="p-5 rounded-xl bg-surface-container-lowest shadow-sm flex flex-col justify-between hover:shadow-md transition-shadow">
                      <div className="flex items-start justify-between">
                        <div className="flex flex-col">
                          <span className="font-label-md text-label-md text-on-surface-variant uppercase tracking-wider">
                            {tr("Fulfillment Rate")}
                          </span>
                          <span className="font-display-lg text-display-lg text-on-surface mt-1 tracking-tight">
                            {overview.kpis.fulfillment_rate.toFixed(1)}%
                          </span>
                        </div>
                        <div className="w-11 h-11 rounded-xl bg-surface-container-high flex items-center justify-center text-on-surface">
                          <span translate="no" className="material-symbols-outlined text-2xl">local_shipping</span>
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
                          {overview.kpis.fulfilled_orders} {tr("of")} {overview.kpis.orders} {tr("orders fulfilled")}
                        </p>
                      </div>
                    </div>

                    <div className="p-5 rounded-xl bg-surface-container-lowest shadow-sm flex flex-col justify-between hover:shadow-md transition-shadow">
                      <div className="flex items-start justify-between">
                        <div className="flex flex-col">
                          <span className="font-label-md text-label-md text-on-surface-variant uppercase tracking-wider">
                            {tr("Store Rating")}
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
                          <span translate="no" className="material-symbols-outlined text-2xl">verified_user</span>
                        </div>
                      </div>
                      <div className="flex items-center gap-2 mt-4 pt-3 bg-surface-container-low/50 -mx-5 -mb-5 px-5 py-2.5 rounded-b-xl">
                        <span translate="no" className="material-symbols-outlined text-secondary text-base">
                          reviews
                        </span>
                        <span className="font-label-sm text-label-sm text-on-surface-variant">
                          {overview.kpis.review_count > 0
                            ? overview.kpis.review_count === 1
                              ? tr("1 verified review")
                              : tr("{count} verified reviews", { count: overview.kpis.review_count.toLocaleString() })
                            : tr("No buyer reviews yet")}
                        </span>
                        <span className="font-label-sm text-label-sm text-primary ml-auto font-semibold">
                          {tr("Tier")} {company.partner_tier}
                        </span>
                      </div>
                    </div>
                  </div>

                  <div className="grid grid-cols-1 xl:grid-cols-3 gap-6">
                    <div className="xl:col-span-2 p-6 rounded-xl bg-surface-container-lowest shadow-sm">
                      <div className="flex flex-col sm:flex-row sm:items-start sm:justify-between gap-3 mb-4">
                        <div>
                          <h2 className="font-title-lg text-title-lg text-on-surface">
                            {tr("Revenue & Orders")}
                          </h2>
                          <p className="font-body-sm text-body-sm text-on-surface-variant mt-1">
                            {tr("Live order volume and revenue for")}{" "}
                            {tr(overview.range.label) === overview.range.label
                              ? overview.range.label.toLowerCase()
                              : tr(overview.range.label)}
                          </p>
                        </div>
                        <div className="flex items-center gap-4 font-label-sm text-label-sm text-on-surface-variant">
                          <span className="inline-flex items-center gap-1.5">
                            <span className="w-2.5 h-2.5 rounded-full bg-primary" />
                            {tr("Revenue")}
                          </span>
                          <span className="inline-flex items-center gap-1.5">
                            <span className="w-2.5 h-2.5 rounded-full bg-secondary-fixed-dim" />
                            {tr("Orders")}
                          </span>
                        </div>
                      </div>
                      <RevenueOrdersChart series={overview.series} />
                    </div>

                    <div className="p-6 rounded-xl bg-surface-container-lowest shadow-sm flex flex-col">
                      <div className="flex items-start justify-between gap-3">
                        <div>
                          <h2 className="font-title-lg text-title-lg text-on-surface">
                            {tr("AI Diagnostic Demand")}
                          </h2>
                          <p className="font-body-sm text-body-sm text-on-surface-variant mt-1">
                            {tr("Parts requested in real repair orders")}
                          </p>
                        </div>
                        <div className="w-10 h-10 rounded-xl bg-primary-fixed flex items-center justify-center text-primary shrink-0">
                          <span translate="no" className="material-symbols-outlined">auto_awesome</span>
                        </div>
                      </div>

                      {!benefits.ai_diagnostic_demand || overview.ai_demand_restricted ? (
                        <div className="flex-1 flex flex-col items-center justify-center text-center py-10 px-2">
                          <span className="w-12 h-12 rounded-full bg-amber-100 text-amber-700 flex items-center justify-center mb-3">
                            <span translate="no" className="material-symbols-outlined text-2xl">lock</span>
                          </span>
                          <p className="font-title-md text-title-md text-on-surface">
                            {tr("AI Diagnostic Demand restricted")}
                          </p>
                          <p className="font-body-sm text-body-sm text-on-surface-variant mt-1 max-w-[240px]">
                            {tr("AI Diagnostic Demand is restricted for Tier 2 Partner sellers ($79/mo). Upgrade to Tier 1 ($199/mo) to unlock AI demand insights.")}
                          </p>
                          <button
                            type="button"
                            onClick={() => setActiveNav("company-profile")}
                            className="mt-4 inline-flex items-center justify-center rounded-lg bg-primary px-4 py-2 font-label-md text-label-md text-on-primary hover:bg-primary-container transition-colors"
                          >
                            {tr("View Partner Tiers & Upgrade")}
                          </button>
                        </div>
                      ) : overview.diagnostic_demand.length === 0 ? (
                        <div className="flex-1 flex flex-col items-center justify-center text-center py-10">
                          <span translate="no" className="material-symbols-outlined text-3xl text-secondary">
                            insights
                          </span>
                          <p className="font-body-md text-on-surface-variant mt-3 max-w-[220px]">
                            {tr("No diagnostic demand recorded for this period yet.")}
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
                                    {item.code ? tr("Error code {code}", { code: item.code }) : item.sku || tr("No SKU linked")}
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
                          {tr("View catalog analytics")}
                          <span translate="no" className="material-symbols-outlined text-lg">arrow_forward</span>
                        </button>
                      </div>
                    </div>
                  </div>

                  <div className="grid grid-cols-1 xl:grid-cols-3 gap-6">
                    <div className="xl:col-span-2 rounded-xl bg-surface-container-lowest shadow-sm overflow-hidden">
                      <div className="flex items-center justify-between gap-3 px-6 pt-6 pb-4">
                        <div>
                          <h2 className="font-title-lg text-title-lg text-on-surface">{tr("Recent Orders")}</h2>
                          <p className="font-body-sm text-body-sm text-on-surface-variant mt-1">
                            {tr("Latest orders matched to your catalog")}
                          </p>
                        </div>
                        <button
                          type="button"
                          onClick={() => setActiveNav("orders")}
                          className="inline-flex items-center gap-1.5 font-label-lg text-label-lg text-primary hover:text-primary-container"
                        >
                          {tr("View all")}
                          <span translate="no" className="material-symbols-outlined text-lg">arrow_forward</span>
                        </button>
                      </div>
                      {overview.recent_orders.length === 0 ? (
                        <div className="px-6 pb-8 pt-2 text-center text-on-surface-variant font-body-md">
                          {tr("No orders recorded in this period.")}
                        </div>
                      ) : (
                        <div className="overflow-x-auto">
                          <table className="w-full min-w-[720px] text-left border-collapse">
                            <thead>
                              <tr className="bg-surface-container-low text-on-surface-variant font-label-sm uppercase">
                                <th className="py-3 px-6">{tr("Order")}</th>
                                <th className="py-3 px-4">{tr("Customer")}</th>
                                <th className="py-3 px-4">{tr("Part")}</th>
                                <th className="py-3 px-4 text-right">{tr("Total")}</th>
                                <th className="py-3 px-4">{tr("Status")}</th>
                                <th className="py-3 px-6 text-right">{tr("Date")}</th>
                              </tr>
                            </thead>
                            <tbody className="divide-y divide-surface-container font-body-sm">
                              {overview.recent_orders.map((order) => (
                                <tr
                                  key={order.id}
                                  role="button"
                                  tabIndex={0}
                                  onClick={() => void handleOpenOrderDetail(order)}
                                  onKeyDown={(event) => {
                                    if (event.key === "Enter" || event.key === " ") {
                                      event.preventDefault();
                                      void handleOpenOrderDetail(order);
                                    }
                                  }}
                                  className="cursor-pointer hover:bg-surface-container-low/70 focus-visible:outline-none focus-visible:bg-surface-container-low transition-colors"
                                >
                                  <td className="py-3.5 px-6 font-mono font-bold text-primary underline-offset-2 hover:underline">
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
                                      {tr(formatOrderStatus(order.status))}
                                    </span>
                                  </td>
                                  <td className="py-3.5 px-6 text-right text-on-surface-variant">
                                    <div className="inline-flex items-center justify-end gap-1.5">
                                      <span>{order.created_at_label}</span>
                                      <span translate="no" className="material-symbols-outlined text-base text-on-surface-variant/60">chevron_right</span>
                                    </div>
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
                            {tr("Low Stock Alerts")}
                          </h2>
                          <p className="font-body-sm text-body-sm text-on-surface-variant mt-1">
                            {tr("Listings at or below 10 units")}
                          </p>
                        </div>
                        <span className="px-2.5 py-1 rounded-full bg-tertiary-fixed text-on-tertiary-fixed font-label-sm">
                          {overview.low_stock.length}{" "}
                          {overview.low_stock.length === 1 ? tr("item") : tr("items")}
                        </span>
                      </div>

                      {overview.low_stock.length === 0 ? (
                        <div className="flex-1 flex flex-col items-center justify-center text-center py-10">
                          <span translate="no" className="material-symbols-outlined text-3xl text-primary">
                            inventory
                          </span>
                          <p className="font-body-md text-on-surface-variant mt-3 max-w-[220px]">
                            {tr("All active listings are above the restock threshold.")}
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
                                <span translate="no" className="material-symbols-outlined text-xl">inventory_2</span>
                              </div>
                              <div className="min-w-0 flex-1">
                                <p className="font-label-md text-label-md text-on-surface truncate">
                                  {item.title}
                                </p>
                                <p className="font-body-sm text-body-sm text-on-surface-variant">
                                  {item.sku || tr("No SKU")} · {formatCurrency(item.price)}
                                </p>
                              </div>
                              <div className="text-right shrink-0">
                                <p className="font-label-md text-label-md text-error">
                                  {item.stock === 0 ? tr("Out of stock") : tr("{count} left", { count: item.stock })}
                                </p>
                                <button
                                  type="button"
                                  onClick={() => {
                                    setSearchQuery(item.sku);
                                    setActiveNav("inventory");
                                  }}
                                  className="font-label-sm text-label-sm text-primary hover:text-primary-container"
                                >
                                  {tr("Restock")}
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
                          {tr("Manage inventory")}
                          <span translate="no" className="material-symbols-outlined text-lg">arrow_forward</span>
                        </button>
                      </div>
                    </div>
                  </div>
                </>
              ) : null}
            </div>
          )
          )}

          {/* ORDERS VIEW */}
          {activeNav === "orders" && (
            <div className="flex flex-col w-full">
              <div className="flex flex-col md:flex-row md:items-end justify-between gap-4 mb-8">
                <div className="flex flex-col gap-1">
                  <div className="flex items-center gap-2">
                    <span className="font-label-sm text-label-sm uppercase tracking-wider text-primary bg-primary-fixed px-2.5 py-1 rounded-full">{tr("Fulfillment Operations")}</span>
                    <span className="font-label-sm text-label-sm text-on-surface-variant">•</span>
                    <span className="font-label-sm text-label-sm text-on-surface-variant">{tr("EU Central Hub")}</span>
                  </div>
                  <h1 className="font-headline-lg text-headline-lg text-on-surface mt-1">{tr("Orders & Fulfillment")}</h1>
                </div>
                <div className="flex flex-wrap items-center gap-3">
                  <button
                    className="flex items-center gap-2 px-4 py-2.5 rounded-lg bg-surface-container-lowest text-on-surface font-label-lg text-label-lg shadow-sm hover:bg-surface-container transition-colors"
                    id="btn-export-csv"
                    type="button"
                    onClick={handleExportOrdersCsv}
                  >
                    <span translate="no" className="material-symbols-outlined text-lg text-secondary">download</span>
                    <span>{tr("Export CSV")}</span>
                  </button>
                  <button
                    className="flex items-center gap-2 px-5 py-2.5 rounded-lg bg-primary-container text-on-primary font-label-lg text-label-lg shadow-md hover:bg-primary transition-colors"
                    id="btn-print-labels"
                    type="button"
                    onClick={() => handlePrintLabels()}
                  >
                    <span translate="no" className="material-symbols-outlined text-lg">print</span>
                    <span>{tr("Print Shipping Labels")}</span>
                  </button>
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4 mb-8">
                <div className="bg-surface-container-lowest rounded-xl p-5 shadow-sm flex flex-col justify-between gap-3 relative overflow-hidden">
                  <div className="flex items-center justify-between">
                    <span className="font-label-md text-label-md text-on-surface-variant uppercase tracking-wider">{tr("All Orders")}</span>
                    <span className="w-8 h-8 rounded-lg bg-primary-fixed flex items-center justify-center text-primary">
                      <span translate="no" className="material-symbols-outlined text-lg">receipt_long</span>
                    </span>
                  </div>
                  <div className="flex items-baseline justify-between">
                    <span className="font-display-lg text-display-lg text-on-surface">{formatNumber(orderSummary.total)}</span>
                    <span className="font-label-sm text-label-sm text-primary bg-primary-fixed px-2 py-0.5 rounded-full">+12.4%</span>
                  </div>
                  <div className="w-full h-1 bg-surface-container rounded-full overflow-hidden">
                    <div className="h-full bg-primary w-full rounded-full"></div>
                  </div>
                </div>
                <div className="bg-surface-container-lowest rounded-xl p-5 shadow-sm flex flex-col justify-between gap-3 relative overflow-hidden">
                  <div className="flex items-center justify-between">
                    <span className="font-label-md text-label-md text-on-surface-variant uppercase tracking-wider">{tr("Pending Dispatch")}</span>
                    <span className="w-8 h-8 rounded-lg bg-tertiary-fixed flex items-center justify-center text-on-tertiary-fixed-variant">
                      <span translate="no" className="material-symbols-outlined text-lg">pending_actions</span>
                    </span>
                  </div>
                  <div className="flex items-baseline justify-between">
                    <span className="font-display-lg text-display-lg text-on-surface">{formatNumber(orderCounts.pending)}</span>
                    <span className="font-label-sm text-label-sm text-on-tertiary-fixed-variant bg-tertiary-fixed px-2 py-0.5 rounded-full">{tr("Action Req.")}</span>
                  </div>
                  <div className="w-full h-1 bg-surface-container rounded-full overflow-hidden">
                    <div className="h-full bg-on-tertiary-container w-1/4 rounded-full"></div>
                  </div>
                </div>
                <div className="bg-surface-container-lowest rounded-xl p-5 shadow-sm flex flex-col justify-between gap-3 relative overflow-hidden">
                  <div className="flex items-center justify-between">
                    <span className="font-label-md text-label-md text-on-surface-variant uppercase tracking-wider">{tr("In Transit")}</span>
                    <span className="w-8 h-8 rounded-lg bg-secondary-container flex items-center justify-center text-on-secondary-fixed-variant">
                      <span translate="no" className="material-symbols-outlined text-lg">local_shipping</span>
                    </span>
                  </div>
                  <div className="flex items-baseline justify-between">
                    <span className="font-display-lg text-display-lg text-on-surface">{formatNumber(orderCounts.shipped)}</span>
                    <span className="font-label-sm text-label-sm text-on-secondary-fixed-variant bg-secondary-container px-2 py-0.5 rounded-full">{tr("On Time")}</span>
                  </div>
                  <div className="w-full h-1 bg-surface-container rounded-full overflow-hidden">
                    <div className="h-full bg-secondary w-2/5 rounded-full"></div>
                  </div>
                </div>
                <div className="bg-surface-container-lowest rounded-xl p-5 shadow-sm flex flex-col justify-between gap-3 relative overflow-hidden">
                  <div className="flex items-center justify-between">
                    <span className="font-label-md text-label-md text-on-surface-variant uppercase tracking-wider">{tr("Delivered")}</span>
                    <span className="w-8 h-8 rounded-lg bg-surface-container-high flex items-center justify-center text-primary">
                      <span translate="no" className="material-symbols-outlined text-lg" style={{ fontVariationSettings: '"FILL" 1' }}>check_circle</span>
                    </span>
                  </div>
                  <div className="flex items-baseline justify-between">
                    <span className="font-display-lg text-display-lg text-on-surface">{formatNumber(orderCounts.delivered)}</span>
                    <span className="font-label-sm text-label-sm text-primary bg-surface-container-high px-2 py-0.5 rounded-full">{tr("99.1% SLA")}</span>
                  </div>
                  <div className="w-full h-1 bg-surface-container rounded-full overflow-hidden">
                    <div className="h-full bg-surface-tint w-3/4 rounded-full"></div>
                  </div>
                </div>
              </div>

              <div className="bg-surface-container-lowest rounded-xl p-4 shadow-sm mb-6 flex flex-col xl:flex-row xl:items-center justify-between gap-4">
                <div className="flex flex-wrap items-center gap-1.5 bg-surface-container-low p-1.5 rounded-lg" id="status-tabs">
                  {[
                    { key: "all", label: "All" },
                    { key: "pending", label: "Pending" },
                    { key: "shipped", label: "Shipped" },
                    { key: "delivered", label: "Delivered" },
                    { key: "returned", label: "Returns" },
                  ].map((tab) => {
                    const active = orderStatusFilter === tab.key;
                    return (
                      <button
                        key={tab.key}
                        type="button"
                        onClick={() => selectOrderTab(tab.key as OrderStatusFilter)}
                        className={`status-tab px-3.5 py-1.5 rounded-md font-label-md text-label-md transition-colors ${
                          active
                            ? "bg-primary text-on-primary shadow-sm"
                            : "text-on-surface-variant hover:text-on-surface hover:bg-surface-container"
                        }`}
                      >
                        {tr(tab.label)}
                      </button>
                    );
                  })}
                </div>
                <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-3">
                  <div className="relative flex items-center w-full sm:w-72">
                    <span translate="no" className="material-symbols-outlined absolute left-3 text-secondary text-lg">search</span>
                    <input
                      className="w-full pl-10 pr-4 py-2 bg-surface-container-low rounded-lg font-body-sm text-body-sm text-on-surface placeholder:text-on-surface-variant focus:outline-none focus:bg-surface-container transition-colors"
                      id="order-search"
                      placeholder={tr("Search order ID, customer, SKU...")}
                      type="text"
                      value={orderSearchQuery}
                      onChange={(e) => {
                        setOrderSearchQuery(e.target.value);
                        setOrderPage(1);
                      }}
                    />
                  </div>
                  <div className="relative flex items-center">
                    <span translate="no" className="material-symbols-outlined absolute left-3 text-secondary text-lg pointer-events-none">local_shipping</span>
                    <select
                      className="appearance-none pl-10 pr-9 py-2 bg-surface-container-low rounded-lg font-label-md text-label-md text-on-surface focus:outline-none focus:bg-surface-container cursor-pointer transition-colors"
                      id="fulfillment-filter"
                      value={orderFulfillmentFilter}
                      onChange={(e) => {
                        setOrderFulfillmentFilter(e.target.value as OrderFulfillmentFilter);
                        setOrderPage(1);
                      }}
                    >
                      <option value="all">{tr("All Fulfillment Channels")}</option>
                      <option value="hodowo_direct">{tr("Howdowo Direct 24h")}</option>
                      <option value="self_ship">{tr("Self-Ship")}</option>
                    </select>
                    <span translate="no" className="material-symbols-outlined absolute right-2.5 text-secondary text-lg pointer-events-none">expand_more</span>
                  </div>
                </div>
              </div>

              <div className="bg-surface-container-lowest rounded-xl shadow-sm overflow-hidden">
                <div className="overflow-x-auto">
                  <table className="w-full text-left border-collapse">
                    <thead>
                      <tr className="bg-surface-container-low text-on-surface-variant">
                        <th className="py-3.5 px-5 font-label-sm text-label-sm uppercase tracking-wider">{tr("Order ID")}</th>
                        <th className="py-3.5 px-4 font-label-sm text-label-sm uppercase tracking-wider">{tr("Date")}</th>
                        <th className="py-3.5 px-4 font-label-sm text-label-sm uppercase tracking-wider">{tr("Customer / Workshop")}</th>
                        <th className="py-3.5 px-4 font-label-sm text-label-sm uppercase tracking-wider">{tr("Product & SKU")}</th>
                        <th className="py-3.5 px-4 font-label-sm text-label-sm uppercase tracking-wider">{tr("Fulfillment")}</th>
                        <th className="py-3.5 px-4 font-label-sm text-label-sm uppercase tracking-wider text-right">{tr("Total")}</th>
                        <th className="py-3.5 px-4 font-label-sm text-label-sm uppercase tracking-wider">{tr("Status")}</th>
                        <th className="py-3.5 px-5 font-label-sm text-label-sm uppercase tracking-wider text-right">{tr("Quick Actions")}</th>
                      </tr>
                    </thead>
                    <tbody className="bg-surface-container-lowest" id="orders-table-body">
                      {visibleOrders.length === 0 ? (
                        <tr>
                          <td colSpan={8} className="py-12 text-center text-on-surface-variant font-body-md">
                            {tr("No matching orders found.")}
                          </td>
                        </tr>
                      ) : (
                        visibleOrders.map((order, idx) => {
                          const isEven = idx % 2 === 1;
                          return (
                            <tr
                              key={order.id}
                              role="button"
                              tabIndex={0}
                              onClick={() => void handleOpenOrderDetail(order)}
                              onKeyDown={(event) => {
                                if (event.key === "Enter" || event.key === " ") {
                                  event.preventDefault();
                                  void handleOpenOrderDetail(order);
                                }
                              }}
                              className={`order-row cursor-pointer transition-colors ${isEven ? "bg-surface-container-low/30" : ""} hover:bg-surface-container-low/70 focus-visible:outline-none focus-visible:bg-surface-container-low`}
                            >
                              <td className="py-4 px-5 font-label-lg text-label-lg text-primary whitespace-nowrap underline-offset-2 hover:underline">{order.id}</td>
                              <td className="py-4 px-4 font-body-sm text-body-sm text-on-surface-variant whitespace-nowrap">{order.created_at_label || "Oct 24, 14:22"}</td>
                              <td className="py-4 px-4">
                                <div className="flex flex-col">
                                  <span className="font-label-md text-label-md text-on-surface">{order.customer || "Apex Appliance Repair"}</span>
                                  <span className="font-body-sm text-body-sm text-on-surface-variant">{order.destination || "Munich, DE • Pro Tier"}</span>
                                </div>
                              </td>
                              <td className="py-4 px-4">
                                <div className="flex flex-col max-w-xs">
                                  <span className="font-label-md text-label-md text-on-surface truncate">{order.part_needed || order.appliance || "Bosch Genuine OEM Drain Pump Motor"}</span>
                                  <span className="font-body-sm text-body-sm text-on-surface-variant">{tr("SKU:")} {order.sku || "BSH-00145787"} {tr("• Qty:")} {order.items_count || 1}</span>
                                </div>
                              </td>
                              <td className="py-4 px-4 whitespace-nowrap">
                                <div className="flex flex-col gap-1 items-start">
                                  <span
                                    className={`inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-md font-label-sm text-label-sm ${
                                      order.fulfillment_channel === "self_ship"
                                        ? "bg-surface-container-high text-on-surface"
                                        : "bg-primary-fixed text-on-primary-fixed-variant"
                                    }`}
                                  >
                                    <span translate="no" className="material-symbols-outlined text-sm">
                                      {order.fulfillment_channel === "self_ship" ? "local_shipping" : "bolt"}
                                    </span>
                                    {order.fulfillment_label || tr("Howdowo Direct 24h")}
                                  </span>
                                  <span className="font-body-sm text-[11px] text-on-surface-variant pl-0.5">
                                    {order.carrier
                                      ? order.shipment_provider === "shipstation"
                                        ? `${order.carrier} · ShipStation`
                                        : order.carrier
                                      : order.fulfillment_channel === "self_ship"
                                        ? tr("Choose carrier")
                                        : tr("HoDoWo / ShipStation")}
                                  </span>
                                </div>
                              </td>
                              <td className="py-4 px-4 font-label-lg text-label-lg text-on-surface text-right whitespace-nowrap">{formatCurrency(order.total)}</td>
                              <td className="py-4 px-4 whitespace-nowrap">
                                <span className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full font-label-sm text-label-sm ${orderStatusClass(order.status)}`}>
                                  <span className="w-1.5 h-1.5 rounded-full bg-current"></span>
                                  {tr(formatOrderStatus(order.status))}
                                </span>
                              </td>
                              <td className="py-4 px-5 text-right whitespace-nowrap">
                                <div className="inline-flex items-center gap-1.5">
                                  <button
                                    className="action-print-label p-2 rounded-lg bg-surface-container-low text-on-surface-variant hover:bg-primary hover:text-on-primary transition-colors disabled:opacity-50"
                                    title={order.has_label || order.label_url ? tr("Download Label") : tr("Print Label")}
                                    type="button"
                                    disabled={labelLoadingId === order.id}
                                    onClick={(event) => {
                                      event.stopPropagation();
                                      void handleOrderLabel(order);
                                    }}
                                  >
                                    <span translate="no" className={`material-symbols-outlined text-lg ${labelLoadingId === order.id ? "animate-spin" : ""}`}>
                                      {labelLoadingId === order.id ? "progress_activity" : "print"}
                                    </span>
                                  </button>
                                  <button
                                    className="action-view-details px-3 py-1.5 rounded-lg bg-surface-container-low text-on-surface font-label-md text-label-md hover:bg-surface-container-high transition-colors"
                                    type="button"
                                    onClick={(event) => {
                                      event.stopPropagation();
                                      void handleOpenOrderDetail(order);
                                    }}
                                  >
                                    {tr("View Details")}
                                  </button>
                                </div>
                              </td>
                            </tr>
                          );
                        })
                      )}
                    </tbody>
                  </table>
                </div>

                <div className="bg-surface-container-low px-5 py-3.5 flex flex-col sm:flex-row items-center justify-between gap-3">
                  <span className="font-body-sm text-body-sm text-on-surface-variant" id="table-count">
                    {tr("Showing")} {visibleOrders.length} {tr("of")} {filteredOrders.length} {tr("orders")}
                  </span>
                  <div className="flex items-center gap-1.5">
                    <button
                      className="px-3 py-1.5 rounded-lg bg-surface-container-lowest text-on-surface-variant font-label-md text-label-md hover:bg-surface-container transition-colors disabled:opacity-40"
                      type="button"
                      disabled={currentOrderPage <= 1}
                      onClick={() => setOrderPage((p) => Math.max(1, p - 1))}
                    >
                      {tr("Previous")}
                    </button>
                    {Array.from({ length: orderPageCount }, (_, i) => i + 1).map((page) => (
                      <button
                        key={page}
                        className={`px-3 py-1.5 rounded-lg font-label-md text-label-md transition-colors ${
                          page === currentOrderPage
                            ? "bg-primary text-on-primary"
                            : "bg-surface-container-lowest text-on-surface-variant hover:bg-surface-container"
                        }`}
                        type="button"
                        onClick={() => setOrderPage(page)}
                      >
                        {page}
                      </button>
                    ))}
                    <button
                      className="px-3 py-1.5 rounded-lg bg-surface-container-lowest text-on-surface-variant font-label-md text-label-md hover:bg-surface-container transition-colors disabled:opacity-40"
                      type="button"
                      disabled={currentOrderPage >= orderPageCount}
                      onClick={() => setOrderPage((p) => Math.min(orderPageCount, p + 1))}
                    >
                      {tr("Next")}
                    </button>
                  </div>
                </div>
              </div>


            </div>
          )}

          {/* ANALYTICS VIEW */}
          {activeNav === "analytics" && (
            !benefits.analytics ? (
              <div className="bg-surface-container-lowest border border-amber-300 rounded-xl p-10 text-center max-w-2xl mx-auto my-12 shadow-sm space-y-4">
                <div className="w-16 h-16 rounded-full bg-amber-100 text-amber-700 flex items-center justify-center mx-auto">
                  <span translate="no" className="material-symbols-outlined text-3xl">lock</span>
                </div>
                <h3 className="text-2xl font-bold text-on-surface">{tr("Analytics Restricted in Tier 3 / Standard")}</h3>
                <p className="text-on-surface-variant text-sm max-w-md mx-auto">
                  {tr("Analytics and AI breakdown demand telemetry are restricted for Tier 3 / Standard sellers ($29/mo). Upgrade to Tier 2 ($79/mo) or Tier 1 ($199/mo) to unlock telemetry and reporting.")}
                </p>
                <div className="pt-4 flex justify-center gap-4">
                  <button
                    type="button"
                    onClick={() => setActiveNav("inventory")}
                    className="px-6 py-2.5 bg-surface-container-high hover:bg-surface-container-highest text-on-surface font-semibold rounded-lg transition-colors"
                  >
                    {tr("Go to Inventory")}
                  </button>
                  <button
                    type="button"
                    onClick={() => setActiveNav("company-profile")}
                    className="px-6 py-2.5 bg-primary hover:bg-primary-container text-on-primary font-semibold rounded-lg shadow-sm transition-colors"
                  >
                    {tr("View Partner Tiers & Upgrade")}
                  </button>
                </div>
              </div>
            ) : (
            <div className="flex flex-col w-full">
              <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 mb-8">
                <div className="flex flex-col gap-1">
                  <div className="flex items-center gap-2.5 flex-wrap">
                    <span className="font-label-sm text-label-sm uppercase tracking-wider text-primary bg-primary-fixed px-2.5 py-1 rounded-full">
                      {tr("Live Telemetry")}
                    </span>
                    <span className="font-body-sm text-body-sm text-on-surface-variant">
                      {tr("Seller ID #")}{seller.id} • {company.display_hub || company.legal_name}
                    </span>
                  </div>
                  <h1 className="font-headline-lg text-headline-lg text-on-surface">
                    {tr("Store Analytics & Telemetry")}
                  </h1>
                </div>
                <div className="flex flex-wrap items-center gap-3">
                  {analyticsLoading && analytics && (
                    <span className="inline-flex items-center gap-1.5 text-on-surface-variant font-label-sm text-label-sm">
                      <span translate="no" className="material-symbols-outlined text-base animate-spin">
                        progress_activity
                      </span>
                      {tr("Refreshing")}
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
                      <span translate="no" className="material-symbols-outlined text-lg text-primary">
                        calendar_today
                      </span>
                      <span>
                        {tr(ANALYTICS_RANGE_OPTIONS.find(
                          (option) => option.value === analyticsRange
                        )?.label ?? "Last 30 Days")}
                      </span>
                      <span translate="no" className="material-symbols-outlined text-lg text-on-surface-variant">
                        expand_more
                      </span>
                    </button>
                    {analyticsMenuOpen && (
                      <>
                        <button
                          type="button"
                          aria-label={tr("Close date range menu")}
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
                                {tr(option.label)}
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
                    <span translate="no" className="material-symbols-outlined text-lg">
                      picture_as_pdf
                    </span>
                    <span>{tr("Download PDF Report")}</span>
                  </button>
                </div>
              </div>

              {analyticsLoading && !analytics ? (
                <div className="flex flex-col items-center justify-center gap-3 py-24 text-on-surface-variant">
                  <span translate="no" className="material-symbols-outlined text-3xl animate-spin text-primary">
                    progress_activity
                  </span>
                  <span className="font-body-md text-body-md">
                    {tr("Loading live store telemetry…")}
                  </span>
                </div>
              ) : analyticsError && !analytics ? (
                <div className="rounded-xl bg-error-container text-on-error-container p-6 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                  <div className="flex items-start gap-3">
                    <span translate="no" className="material-symbols-outlined text-2xl">error</span>
                    <div>
                      <p className="font-label-lg text-label-lg">{tr("Telemetry unavailable")}</p>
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
                    {tr("Retry")}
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
                          {tr("Gross Merchandise Value")}
                        </span>
                        <span className="w-9 h-9 rounded-lg bg-primary-fixed text-primary flex items-center justify-center shrink-0">
                          <span translate="no" className="material-symbols-outlined text-xl">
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
                          <span translate="no" className="material-symbols-outlined text-xs">
                            {deltaIcon(analytics.kpis.gmv_delta_pct)}
                          </span>
                          {tr(formatSignedPercent(analytics.kpis.gmv_delta_pct))}
                        </span>
                      </div>
                      <div className="flex items-center justify-between pt-1 gap-3">
                        <span className="font-body-sm text-body-sm text-on-surface-variant">
                          {tr("vs.")} {formatWholeCurrency(analytics.kpis.previous_gmv)} {tr("prev. period")}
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
                          {tr("Catalog Conversion")}
                        </span>
                        <span className="w-9 h-9 rounded-lg bg-secondary-container text-secondary flex items-center justify-center shrink-0">
                          <span translate="no" className="material-symbols-outlined text-xl">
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
                          <span translate="no" className="material-symbols-outlined text-xs">
                            {deltaIcon(analytics.kpis.conversion_delta_pp)}
                          </span>
                          {tr(formatSignedPoints(analytics.kpis.conversion_delta_pp))}
                        </span>
                      </div>
                      <div className="flex items-center justify-between pt-1 gap-3">
                        <span className="font-body-sm text-body-sm text-on-surface-variant">
                          {formatNumber(analytics.kpis.viewed_skus)} {tr("of")}{" "}
                          {formatNumber(analytics.kpis.active_skus)} {tr("active SKUs viewed ·")} {formatNumber(analytics.kpis.product_views)}{" "}
                          {tr("product views")}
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
                          {tr("Avg Order Value")}
                        </span>
                        <span className="w-9 h-9 rounded-lg bg-tertiary-fixed text-on-tertiary-fixed flex items-center justify-center shrink-0">
                          <span translate="no" className="material-symbols-outlined text-xl">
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
                          <span translate="no" className="material-symbols-outlined text-xs">
                            {deltaIcon(analytics.kpis.aov_delta_amount)}
                          </span>
                          {tr(formatSignedCurrency(analytics.kpis.aov_delta_amount))}
                        </span>
                      </div>
                      <div className="flex items-center justify-between pt-1 gap-3">
                        <span className="font-body-sm text-body-sm text-on-surface-variant">
                          {formatNumber(analytics.kpis.fulfilled_orders)} {tr("fulfilled orders")}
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
                          {tr("AI Diagnostic Match Rate")}
                        </span>
                        <span
                          className={`w-9 h-9 rounded-lg flex items-center justify-center shrink-0 ${
                            aiDemandAllowed
                              ? "bg-primary text-on-primary"
                              : "bg-amber-100 text-amber-700"
                          }`}
                        >
                          <span translate="no" className="material-symbols-outlined text-xl">
                            {aiDemandAllowed ? "auto_awesome" : "lock"}
                          </span>
                        </span>
                      </div>
                      {aiDemandAllowed ? (
                        <>
                          <div className="flex items-baseline justify-between gap-2 flex-wrap">
                            <span className="font-display-lg text-display-lg text-primary">
                              {formatPercent(analytics.kpis.ai_matched_share, 0)}
                            </span>
                            <span
                              className={`inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full font-label-sm text-label-sm ${deltaBadgeClass(
                                analytics.kpis.ai_matched_delta_pp
                              )}`}
                            >
                              <span translate="no" className="material-symbols-outlined text-xs">
                                bolt
                              </span>
                              {tr(formatSignedPoints(analytics.kpis.ai_matched_delta_pp))}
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
                              {formatNumber(analytics.kpis.ai_matches)} {tr("of")}{" "}
                              {formatNumber(analytics.kpis.ai_diagnostics)} {tr("AI diagnostics matched ·")}{" "}
                              {formatNumber(analytics.kpis.unique_sessions)} {tr("sessions")}
                            </span>
                          </div>
                        </>
                      ) : (
                        <div className="flex flex-col gap-2">
                          <span className="font-title-md text-title-md text-on-surface">
                            {tr("Restricted in Tier 2")}
                          </span>
                          <span className="font-body-sm text-body-sm text-on-surface-variant">
                            {tr("AI Diagnostic Demand is restricted for Tier 2 Partner sellers ($79/mo). Upgrade to Tier 1 ($199/mo) to unlock AI demand insights.")}
                          </span>
                          <button
                            type="button"
                            onClick={() => setActiveNav("company-profile")}
                            className="self-start font-label-md text-label-md text-primary font-semibold hover:underline"
                          >
                            {tr("View Partner Tiers & Upgrade")}
                          </button>
                        </div>
                      )}
                    </div>
                  </div>

                  <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
                    <div className="lg:col-span-8 bg-surface-container-lowest rounded-xl p-6 shadow-sm flex flex-col justify-between">
                      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 mb-6">
                        <div>
                          <h2 className="font-title-lg text-title-lg text-on-surface">
                            {tr("Sales & Revenue Trend")}
                          </h2>
                          <p className="font-body-sm text-body-sm text-on-surface-variant">
                            {aiDemandAllowed
                              ? tr("Gross revenue (bars) vs. AI part matches (line)")
                              : tr("Revenue and orders over the selected period")}
                          </p>
                        </div>
                        <div className="flex items-center gap-4">
                          <div className="flex items-center gap-2">
                            <span className="w-3 h-3 rounded-sm bg-primary" />
                            <span className="font-label-sm text-label-sm text-on-surface-variant">
                              {tr("Revenue ($)")}
                            </span>
                          </div>
                          {aiDemandAllowed && (
                            <div className="flex items-center gap-2">
                              <span className="w-3 h-0.5 bg-on-tertiary-container" />
                              <span className="font-label-sm text-label-sm text-on-surface-variant">
                                {tr("AI Matches")}
                              </span>
                            </div>
                          )}
                        </div>
                      </div>
                      <AnalyticsTrendChart
                        series={analytics.series}
                        showAiMatches={aiDemandAllowed}
                      />
                    </div>

                    <div className="lg:col-span-4 bg-surface-container-lowest rounded-xl p-6 shadow-sm flex flex-col justify-between">
                      <div className="flex items-center justify-between mb-6 gap-3">
                        <div>
                          <h2 className="font-title-lg text-title-lg text-on-surface">
                            {tr("Sales by Category")}
                          </h2>
                          <p className="font-body-sm text-body-sm text-on-surface-variant">
                            {tr("Share of")} {formatWholeCurrency(analytics.kpis.gmv)} {tr("GMV")}
                          </p>
                        </div>
                        <span translate="no" className="material-symbols-outlined text-on-surface-variant">
                          pie_chart
                        </span>
                      </div>
                      {analytics.categories.length === 0 ? (
                        <div className="flex-1 flex items-center justify-center py-10 text-center text-on-surface-variant font-body-sm text-body-sm">
                          {tr("No category revenue recorded for this period.")}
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
                          {tr("Fastest growing")}
                        </span>
                        {analytics.fastest_growing ? (
                          <span className="font-label-md text-label-md text-primary text-right">
                            {analytics.fastest_growing.name} (
                            {tr(formatSignedPercent(
                              analytics.fastest_growing.growth_pct
                            ))}
                            )
                          </span>
                        ) : (
                          <span className="font-label-md text-label-md text-on-surface-variant text-right">
                            {tr("No prior-period baseline")}
                          </span>
                        )}
                      </div>
                    </div>
                  </div>

                  <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
                    <div className="lg:col-span-12 bg-surface-container-lowest rounded-xl p-6 shadow-sm overflow-hidden">
                      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 mb-5">
                        <div>
                          <h2 className="font-title-lg text-title-lg text-on-surface">
                            {tr("Top Performing SKUs")}
                          </h2>
                          <p className="font-body-sm text-body-sm text-on-surface-variant">
                            {aiDemandAllowed
                              ? tr("Ranked by revenue, product views and AI matches recorded in the selected period")
                              : tr("Ranked by revenue, product views and orders recorded in the selected period")}
                          </p>
                        </div>
                        <span className="font-label-md text-label-md text-primary bg-primary-fixed px-3 py-1 rounded-full self-start sm:self-auto">
                          {tr("Showing top")} {analytics.top_skus.length} {tr("of")}{" "}
                          {analytics.total_skus} {tr("SKUs")}
                        </span>
                      </div>
                      <div className="overflow-x-auto">
                        <table className="w-full text-left border-collapse">
                          <thead>
                            <tr className="bg-surface-container-low">
                              <th className="py-3 px-4 rounded-l-lg font-label-md text-label-md text-on-surface-variant uppercase tracking-wider">
                                {tr("SKU")}
                              </th>
                              <th className="py-3 px-4 font-label-md text-label-md text-on-surface-variant uppercase tracking-wider">
                                {tr("Product Name")}
                              </th>
                              <th className="py-3 px-4 font-label-md text-label-md text-on-surface-variant uppercase tracking-wider text-right">
                                {tr("Views")}
                              </th>
                              {aiDemandAllowed && (
                                <th className="py-3 px-4 font-label-md text-label-md text-on-surface-variant uppercase tracking-wider text-right">
                                  {tr("AI Matches")}
                                </th>
                              )}
                              <th className="py-3 px-4 font-label-md text-label-md text-on-surface-variant uppercase tracking-wider text-right">
                                {tr("Orders")}
                              </th>
                              <th className="py-3 px-4 rounded-r-lg font-label-md text-label-md text-on-surface-variant uppercase tracking-wider text-right">
                                {tr("Revenue")}
                              </th>
                            </tr>
                          </thead>
                          <tbody>
                            {analytics.top_skus.length === 0 ? (
                              <tr>
                                <td
                                  colSpan={aiDemandAllowed ? 6 : 5}
                                  className="py-12 text-center text-on-surface-variant font-body-md text-body-md"
                                >
                                  {tr("No SKU sales or views recorded for this period.")}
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
                                    {row.sku || tr("No SKU")}
                                  </td>
                                  <td className="py-3.5 px-4 font-label-lg text-label-lg text-on-surface">
                                    {row.title}
                                  </td>
                                  <td className="py-3.5 px-4 font-body-md text-body-md text-on-surface-variant text-right">
                                    {formatNumber(row.views)}
                                  </td>
                                  {aiDemandAllowed && (
                                    <td className="py-3.5 px-4 text-right">
                                      <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full bg-primary-fixed text-on-primary-fixed font-label-sm text-label-sm">
                                        {formatNumber(row.ai_matches)}
                                      </span>
                                    </td>
                                  )}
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
                  </div>

                  <p className="font-body-sm text-body-sm text-on-surface-variant">
                    {aiDemandAllowed
                      ? tr("Metrics are computed live by the marketplace backend from seller orders, real product-detail views, AI diagnosis and part-match events, return/warranty status changes and catalog SKUs. Catalog conversion is the share of viewed SKUs that sold in the period; AI diagnostic match rate is the share of diagnoses that resolved to one of your SKUs.")
                      : tr("Metrics are computed live by the marketplace backend from seller orders, real product-detail views, return/warranty status changes and catalog SKUs. AI diagnostic demand metrics are restricted for your partner tier.")}
                  </p>
                </div>
              ) : null}
            </div>
          )
          )}

          {/* TEAM APPROVALS & ROLES MANAGEMENT VIEW */}
          {activeNav === "approvals" && seller.is_admin && (
            <div className="flex flex-col w-full gap-8">
              {/* Header & Invite */}
              <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
                <div className="flex flex-col gap-1">
                  <span className="font-label-sm text-label-sm uppercase tracking-wider text-primary bg-primary-fixed px-2.5 py-1 rounded-full self-start">
                    {tr("Company Administration")}
                  </span>
                  <h1 className="font-headline-lg text-headline-lg text-on-surface">
                    {tr("Team Access & Permissions")}
                  </h1>
                  <p className="font-body-md text-body-md text-on-surface-variant">
                    {tr("Manage colleague access levels, security scopes, and pending team requests for {company}.", { company: company.legal_name })}
                  </p>
                </div>
                <button
                  type="button"
                  onClick={() => void fetchApprovals()}
                  className="flex items-center gap-2 px-4 py-2.5 rounded-lg bg-surface-container-lowest font-label-lg text-label-lg text-on-surface shadow-sm hover:bg-surface-container-low transition-colors cursor-pointer"
                >
                  <span translate="no" className="material-symbols-outlined text-lg text-primary">refresh</span>
                  {tr("Refresh Team")}
                </button>
              </div>

              {/* Invite Form */}
              <form
                onSubmit={handleInvite}
                className="bg-surface-container-lowest rounded-xl shadow-sm p-5 flex flex-col lg:flex-row lg:items-end gap-4 border border-outline-variant/30"
              >
                <div className="flex flex-col gap-1 flex-1">
                  <label className="font-label-md text-label-md text-on-surface font-semibold" htmlFor="invite-name">
                    {tr("Colleague name (optional)")}
                  </label>
                  <input
                    id="invite-name"
                    type="text"
                    value={inviteName}
                    onChange={(e) => setInviteName(e.target.value)}
                    placeholder={tr("e.g. Anna Schmidt")}
                    className="h-11 px-3 rounded-lg bg-surface-container-low border border-outline-variant/50 focus:outline-none focus:ring-2 focus:ring-primary"
                  />
                </div>
                <div className="flex flex-col gap-1 flex-1">
                  <label className="font-label-md text-label-md text-on-surface font-semibold" htmlFor="invite-email">
                    {tr("Corporate work email")}
                  </label>
                  <input
                    id="invite-email"
                    type="email"
                    required
                    value={inviteEmail}
                    onChange={(e) => setInviteEmail(e.target.value)}
                    placeholder={tr("colleague@company.com")}
                    className="h-11 px-3 rounded-lg bg-surface-container-low border border-outline-variant/50 focus:outline-none focus:ring-2 focus:ring-primary"
                  />
                </div>
                <button
                  type="submit"
                  disabled={inviteSubmitting}
                  className="h-11 px-5 rounded-lg bg-primary text-on-primary font-label-lg text-label-lg hover:bg-primary-container transition-colors disabled:opacity-60 flex items-center justify-center gap-2 cursor-pointer"
                >
                  <span translate="no" className="material-symbols-outlined text-lg">person_add</span>
                  {inviteSubmitting ? tr("Inviting...") : tr("Invite colleague")}
                </button>
                {inviteMessage && (
                  <p className="font-body-sm text-body-sm text-on-surface-variant lg:max-w-xs">
                    {inviteMessage}
                  </p>
                )}
              </form>

              {/* Section 1: Pending Access Requests */}
              {approvals.length > 0 && (
                <div className="flex flex-col gap-3">
                  <h2 className="font-title-lg text-title-lg text-on-surface font-bold flex items-center gap-2">
                    <span translate="no" className="material-symbols-outlined text-amber-600">pending_actions</span>
                    <span>{tr("Pending Access Requests")} ({approvals.length})</span>
                  </h2>
                  <div className="bg-surface-container-lowest rounded-xl shadow-sm overflow-hidden border border-outline-variant/30">
                    <table className="w-full text-left">
                      <thead className="bg-surface-container-low font-label-sm text-label-sm uppercase tracking-wider text-on-surface-variant">
                        <tr>
                          <th className="px-6 py-3">{tr("Name")}</th>
                          <th className="px-6 py-3">{tr("Work email")}</th>
                          <th className="px-6 py-3">{tr("Requested role")}</th>
                          <th className="px-6 py-3">{tr("Status")}</th>
                          <th className="px-6 py-3 text-right">{tr("Actions")}</th>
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
                              <span className="font-label-sm text-label-sm px-2.5 py-1 rounded-full bg-amber-100 text-amber-700 font-bold">
                                {row.status === "pending_admin_approval" ? tr("Awaiting approval") : tr("Manual review")}
                              </span>
                            </td>
                            <td className="px-6 py-4">
                              <div className="flex items-center justify-end gap-2">
                                <button
                                  type="button"
                                  onClick={() => void handleApproval(row.id, "reject")}
                                  className="px-3 py-1.5 rounded-lg font-label-md text-label-md text-error hover:bg-error-container/40 transition-colors cursor-pointer"
                                >
                                  {tr("Reject")}
                                </button>
                                <button
                                  type="button"
                                  onClick={() => void handleApproval(row.id, "approve")}
                                  className="px-3 py-1.5 rounded-lg font-label-md text-label-md bg-primary text-on-primary hover:bg-primary-container transition-colors cursor-pointer"
                                >
                                  {tr("Approve")}
                                </button>
                              </div>
                            </td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                </div>
              )}

              {/* Section 2: Roles & Permissions System (Active Team Members & Security Scopes) */}
              <div className="flex flex-col gap-4">
                <div className="flex items-center justify-between">
                  <div>
                    <h2 className="font-headline-md text-xl font-bold text-on-surface">
                      {tr("Role & Permissions")}
                    </h2>
                    <p className="font-body-sm text-sm text-on-surface-variant">
                      {tr("Access levels and security scopes for active company workers")}
                    </p>
                  </div>
                  <span className="px-3 py-1 rounded-full bg-primary-fixed text-primary font-label-sm text-xs font-bold">
                    {teamMembers.length === 1
                      ? tr("1 active worker")
                      : tr("{count} active workers", { count: teamMembers.length })}
                  </span>
                </div>

                <div className="space-y-6">
                  {teamMembers.map((member) => {
                    const permissions = member.permissions || { inventory: true, fulfillment: true, analytics: member.is_admin };
                    return (
                      <div
                        key={member.id}
                        className="bg-surface-container-lowest rounded-2xl p-6 shadow-sm border border-outline-variant/30 space-y-5"
                      >
                        {/* Member Header */}
                        <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 pb-4 border-b border-outline-variant/20">
                          <div className="flex items-center gap-3">
                            <div className="w-10 h-10 rounded-full bg-primary text-on-primary flex items-center justify-center font-bold text-sm">
                              {member.full_name.charAt(0)}
                            </div>
                            <div>
                              <div className="flex items-center gap-2">
                                <span className="font-title-md text-base text-on-surface font-bold">{member.full_name}</span>
                                {member.is_admin && (
                                  <span className="px-2.5 py-0.5 rounded-full bg-primary text-on-primary font-label-sm text-[11px] font-bold">
                                    {tr("Admin Access")}
                                  </span>
                                )}
                              </div>
                              <span className="text-xs text-on-surface-variant">{member.email} • {member.role}</span>
                            </div>
                          </div>

                          <div className="flex items-center gap-3">
                            <div className="text-right hidden sm:block">
                              <span className="text-xs font-bold text-secondary block uppercase">{tr("Permission Group")}</span>
                              <span className="text-xs font-semibold text-primary">{member.permission_group || "BSH EU Operations Admin"}</span>
                            </div>
                            <button
                              type="button"
                              onClick={() => handleUpdateTeamMember(member.id, { is_admin: !member.is_admin })}
                              className={`px-3.5 py-2 rounded-xl text-xs font-semibold transition-colors cursor-pointer ${
                                member.is_admin
                                  ? "bg-surface-container-high text-on-surface hover:bg-surface-container-highest"
                                  : "bg-primary text-on-primary hover:bg-primary-container"
                              }`}
                            >
                              {member.is_admin ? tr("Demote from Admin") : tr("Promote to Admin")}
                            </button>
                          </div>
                        </div>

                        {/* 3 Security Scope Cards */}
                        <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                          {/* Scope 1: Inventory Management */}
                          <div className="p-4 rounded-xl bg-surface-container-low/60 border border-outline-variant/30 flex flex-col justify-between gap-3">
                            <div>
                              <div className="flex items-center justify-between mb-1">
                                <div className="flex items-center gap-2 font-bold text-xs text-on-surface">
                                  <span translate="no" className="material-symbols-outlined text-base text-primary">inventory_2</span>
                                  <span>{tr("Inventory Management")}</span>
                                </div>
                                <span className={`px-2 py-0.5 rounded text-[10px] font-bold uppercase ${permissions.inventory !== false ? "bg-emerald-100 text-emerald-800" : "bg-surface-container-high text-secondary"}`}>
                                  {permissions.inventory !== false ? tr("Active") : tr("Inactive")}
                                </span>
                              </div>
                              <p className="text-xs text-on-surface-variant mt-1">
                                {tr("Create, edit, and sync OEM SKU catalogs")}
                              </p>
                            </div>
                            <button
                              type="button"
                              onClick={() =>
                                handleUpdateTeamMember(member.id, {
                                  permissions: { ...permissions, inventory: !permissions.inventory },
                                })
                              }
                              className="mt-2 w-full py-1.5 rounded-lg border border-outline-variant/40 bg-surface-container-lowest text-xs font-semibold text-on-surface hover:bg-surface-container transition-colors cursor-pointer"
                            >
                              {permissions.inventory !== false ? tr("Disable Scope") : tr("Enable Scope")}
                            </button>
                          </div>

                          {/* Scope 2: Order Fulfillment */}
                          <div className="p-4 rounded-xl bg-surface-container-low/60 border border-outline-variant/30 flex flex-col justify-between gap-3">
                            <div>
                              <div className="flex items-center justify-between mb-1">
                                <div className="flex items-center gap-2 font-bold text-xs text-on-surface">
                                  <span translate="no" className="material-symbols-outlined text-base text-primary">local_shipping</span>
                                  <span>{tr("Order Fulfillment")}</span>
                                </div>
                                <span className={`px-2 py-0.5 rounded text-[10px] font-bold uppercase ${permissions.fulfillment !== false ? "bg-emerald-100 text-emerald-800" : "bg-surface-container-high text-secondary"}`}>
                                  {permissions.fulfillment !== false ? tr("Active") : tr("Inactive")}
                                </span>
                              </div>
                              <p className="text-xs text-on-surface-variant mt-1">
                                {tr("Approve dispatches and manage hub cutoffs")}
                              </p>
                            </div>
                            <button
                              type="button"
                              onClick={() =>
                                handleUpdateTeamMember(member.id, {
                                  permissions: { ...permissions, fulfillment: !permissions.fulfillment },
                                })
                              }
                              className="mt-2 w-full py-1.5 rounded-lg border border-outline-variant/40 bg-surface-container-lowest text-xs font-semibold text-on-surface hover:bg-surface-container transition-colors cursor-pointer"
                            >
                              {permissions.fulfillment !== false ? tr("Disable Scope") : tr("Enable Scope")}
                            </button>
                          </div>

                          {/* Scope 3: Analytics & Telemetry */}
                          <div className="p-4 rounded-xl bg-surface-container-low/60 border border-outline-variant/30 flex flex-col justify-between gap-3">
                            <div>
                              <div className="flex items-center justify-between mb-1">
                                <div className="flex items-center gap-2 font-bold text-xs text-on-surface">
                                  <span translate="no" className="material-symbols-outlined text-base text-primary">analytics</span>
                                  <span>{tr("Analytics & Telemetry")}</span>
                                </div>
                                <span className={`px-2 py-0.5 rounded text-[10px] font-bold uppercase ${permissions.analytics ? "bg-emerald-100 text-emerald-800" : "bg-surface-container-high text-secondary"}`}>
                                  {permissions.analytics ? tr("Active") : tr("Inactive")}
                                </span>
                              </div>
                              <p className="text-xs text-on-surface-variant mt-1">
                                {tr("View AI diagnostic error-code matching & SLA reports")}
                              </p>
                            </div>
                            <button
                              type="button"
                              onClick={() =>
                                handleUpdateTeamMember(member.id, {
                                  permissions: { ...permissions, analytics: !permissions.analytics },
                                })
                              }
                              className="mt-2 w-full py-1.5 rounded-lg border border-outline-variant/40 bg-surface-container-lowest text-xs font-semibold text-on-surface hover:bg-surface-container transition-colors cursor-pointer"
                            >
                              {permissions.analytics ? tr("Disable Scope") : tr("Enable Scope")}
                            </button>
                          </div>
                        </div>
                      </div>
                    );
                  })}
                </div>
              </div>
            </div>
          )}

          {/* PLATFORM COMPANY REVIEWS VIEW */}
          {activeNav === "company-review" && seller.is_platform_admin && (
            <div className="flex flex-col w-full">
              <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 mb-8">
                <div className="flex flex-col gap-1">
                  <span className="font-label-sm text-label-sm uppercase tracking-wider text-primary bg-primary-fixed px-2.5 py-1 rounded-full self-start">
                    {tr("Platform Administration")}
                  </span>
                  <h1 className="font-headline-lg text-headline-lg text-on-surface">
                    {tr("Company Verifications")}
                  </h1>
                  <p className="font-body-md text-body-md text-on-surface-variant">
                    {tr("Companies that completed email verification but could not be matched automatically in the GLEIF registry.")}
                  </p>
                </div>
                <button
                  type="button"
                  onClick={() => void fetchCompanyReviews()}
                  className="flex items-center gap-2 px-4 py-2.5 rounded-lg bg-surface-container-lowest font-label-lg text-label-lg text-on-surface shadow-sm hover:bg-surface-container-low transition-colors"
                >
                  <span translate="no" className="material-symbols-outlined text-lg text-primary">refresh</span>
                  {tr("Refresh")}
                </button>
              </div>

              <div className="bg-surface-container-lowest rounded-xl shadow-sm overflow-hidden">
                {companyReviewsLoading ? (
                  <div className="p-10 flex items-center justify-center gap-3 text-on-surface-variant font-label-lg">
                    <span translate="no" className="material-symbols-outlined animate-spin">progress_activity</span>
                    {tr("Loading companies...")}
                  </div>
                ) : companyReviewsError ? (
                  <div className="p-10 text-center text-error font-label-lg">{companyReviewsError}</div>
                ) : companyReviews.length === 0 ? (
                  <div className="p-10 flex flex-col items-center gap-2 text-center">
                    <span translate="no" className="material-symbols-outlined text-4xl text-secondary">domain_verification</span>
                    <p className="font-title-md text-title-md text-on-surface">{tr("No companies awaiting review")}</p>
                    <p className="font-body-sm text-body-sm text-on-surface-variant">
                      {tr("Registrations that request manual verification will appear here.")}
                    </p>
                  </div>
                ) : (
                  <table className="w-full text-left">
                    <thead className="bg-surface-container-low font-label-sm text-label-sm uppercase tracking-wider text-on-surface-variant">
                      <tr>
                        <th className="px-6 py-3">{tr("Company")}</th>
                        <th className="px-6 py-3">{tr("GLEIF")}</th>
                        <th className="px-6 py-3">{tr("VAT")}</th>
                        <th className="px-6 py-3">{tr("Contact")}</th>
                        <th className="px-6 py-3">{tr("Status")}</th>
                        <th className="px-6 py-3 text-right">{tr("Actions")}</th>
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
                                {row.classification_label || row.classification || tr("Unclassified")}
                              </p>
                              {row.warehouse_location && (
                                <p className="font-body-sm text-body-sm text-on-surface-variant">
                                  {row.warehouse_location}
                                </p>
                              )}
                            </td>
                            <td className="px-6 py-4 font-body-sm text-body-sm text-on-surface-variant">
                              <p>{row.lei || tr("No LEI match")}</p>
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
                                  ? tr("GLEIF verified")
                                  : row.gleif_found === false
                                  ? tr("Not found in GLEIF")
                                  : tr("GLEIF unchecked")}
                              </span>
                            </td>
                            <td className="px-6 py-4 font-body-sm text-body-sm text-on-surface-variant">
                              <p>{row.vat_id || "—"}</p>
                              <p>
                                {vat.valid === true
                                  ? `VIES: ${vat.name || "valid"}`
                                  : vat.valid === false
                                  ? tr("VIES: invalid")
                                  : tr("VIES: unchecked")}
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
                                {row.status === "pending_domain" ? tr("Pending domain") : tr("Manual review")}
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
                                  {tr("Reject")}
                                </button>
                                <button
                                  type="button"
                                  disabled={companyReviewBusyId === row.id}
                                  onClick={() => void handleCompanyReview(row.id, "approve")}
                                  className="px-3 py-1.5 rounded-lg font-label-md text-label-md bg-primary text-on-primary hover:bg-primary-container transition-colors disabled:opacity-50"
                                >
                                  {tr("Verify company")}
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
                {editingProduct ? tr("Edit Product Listing") : tr("Add New Product to Catalog")}
              </h3>
              <button
                type="button"
                onClick={() => setProductModalOpen(false)}
                className="text-on-surface-variant hover:text-on-surface p-1 rounded-lg"
              >
                <span translate="no" className="material-symbols-outlined text-xl">close</span>
              </button>
            </div>

            <form className="flex flex-col gap-3.5" onSubmit={handleSaveProduct}>
              <div className="flex flex-col gap-1">
                <label className="font-label-md text-on-surface">{tr("Product Title")}</label>
                <input
                  required
                  type="text"
                  value={formTitle}
                  onChange={(e) => setFormTitle(e.target.value)}
                  placeholder={tr("e.g. Bosch Genuine OEM Heating Element")}
                  className="h-11 px-3 rounded-lg bg-surface-container-low border border-outline-variant/50 focus:outline-none focus:ring-2 focus:ring-primary"
                />
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div className="flex flex-col gap-1">
                  <label className="font-label-md text-on-surface">{tr("SKU Code")}</label>
                  <input
                    required
                    type="text"
                    value={formSku}
                    onChange={(e) => setFormSku(e.target.value)}
                    placeholder={tr("e.g. BSH-00991234")}
                    className="h-11 px-3 rounded-lg bg-surface-container-low border border-outline-variant/50 focus:outline-none focus:ring-2 focus:ring-primary"
                  />
                </div>
                <div className="flex flex-col gap-1">
                  <label className="font-label-md text-on-surface">{tr("Category")}</label>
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
                  <label className="font-label-md text-on-surface">{tr("Appliance Compatibility")}</label>
                  <input
                    type="text"
                    value={formCompatibility}
                    onChange={(e) => setFormCompatibility(e.target.value)}
                    placeholder={tr("e.g. Serie 4, Serie 6")}
                    className="h-11 px-3 rounded-lg bg-surface-container-low border border-outline-variant/50 focus:outline-none focus:ring-2 focus:ring-primary"
                  />
                </div>
                <div className="flex flex-col gap-1">
                  <label className="font-label-md text-on-surface">{tr("Condition")}</label>
                  <select
                    value={formCondition}
                    onChange={(e) => setFormCondition(e.target.value)}
                    className="h-11 px-3 rounded-lg bg-surface-container-low border border-outline-variant/50 focus:outline-none focus:ring-2 focus:ring-primary"
                  >
                    <option value="Brand New OEM">{tr("Brand New OEM")}</option>
                    <option value="Factory Boxed">{tr("Factory Boxed")}</option>
                    <option value="Certified Refurbished">{tr("Certified Refurbished")}</option>
                  </select>
                </div>
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div className="flex flex-col gap-1">
                  <label className="font-label-md text-on-surface">{tr("Unit Price ($)")}</label>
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
                  <label className="font-label-md text-on-surface">{tr("Stock Level")}</label>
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
                  {tr("Cancel")}
                </button>
                <button
                  type="submit"
                  disabled={isSavingProduct}
                  className="px-4 py-2.5 rounded-lg bg-primary text-on-primary font-label-lg hover:bg-primary-container disabled:opacity-60"
                >
                  {isSavingProduct ? tr("Saving...") : editingProduct ? tr("Save Changes") : tr("Create Product")}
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
                <span translate="no" className="material-symbols-outlined text-2xl">warning</span>
              </div>
              <button
                type="button"
                onClick={() => setDeleteTarget(null)}
                className="text-on-surface-variant hover:text-on-surface p-1 rounded-lg"
              >
                <span translate="no" className="material-symbols-outlined text-xl">close</span>
              </button>
            </div>
            <div className="flex flex-col">
              <h3 className="font-headline-md text-headline-md text-on-surface tracking-tight">
                {tr("Remove Product from Catalog?")}
              </h3>
              <p className="font-body-md text-body-md text-on-surface-variant mt-1.5 leading-relaxed">
                {tr("Are you sure you want to delete")}{" "}
                <span className="font-semibold text-on-surface">{deleteTarget.title}</span> (
                <span className="font-mono text-on-surface-variant">{deleteTarget.sku}</span>{tr(")? This action de-lists the item immediately from the Howdowo Marketplace and cancels any pending diagnostic mappings.")}
              </p>
            </div>
            <div className="p-3 bg-surface-container-low rounded-lg flex items-start gap-2.5">
              <span translate="no" className="material-symbols-outlined text-on-tertiary-container text-lg mt-0.5">info</span>
              <p className="text-on-surface-variant font-body-sm text-body-sm leading-snug">
                {tr("Orders already placed for this SKU will remain active in the Orders panel for fulfillment.")}
              </p>
            </div>
            <div className="flex items-center justify-end gap-3 mt-2">
              <button
                type="button"
                onClick={() => setDeleteTarget(null)}
                className="px-4 py-2.5 rounded-lg bg-surface-container-high text-on-surface font-label-lg text-label-lg hover:bg-surface-container transition-colors"
              >
                {tr("Cancel")}
              </button>
              <button
                type="button"
                onClick={handleConfirmDelete}
                className="px-4 py-2.5 rounded-lg bg-error text-on-error font-label-lg text-label-lg hover:opacity-95 shadow-sm transition-opacity flex items-center gap-2"
              >
                <span translate="no" className="material-symbols-outlined text-base">delete_forever</span>
                {tr("Confirm Deletion")}
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Order Manifest / Tracking Timeline Modal */}
      {orderDetail && (
        <div
          className="fixed inset-0 z-50 bg-inverse-surface/60 backdrop-blur-sm flex items-center justify-center p-4"
          onClick={(event) => {
            if (event.target === event.currentTarget) setOrderDetail(null);
          }}
        >
          <div className="bg-surface-container-lowest max-w-2xl w-full rounded-2xl shadow-xl flex flex-col max-h-[90vh] overflow-hidden">
            <div className="flex items-start justify-between gap-4 p-6 border-b border-outline-variant/40">
              <div className="flex flex-col gap-1">
                <span className="font-label-sm text-label-sm uppercase tracking-wider text-on-surface-variant">
                  {tr("Order manifest")}
                </span>
                <div className="flex items-center gap-3 flex-wrap">
                  <h3 className="font-headline-md text-headline-md text-on-surface tracking-tight">
                    {orderDetail.id}
                  </h3>
                  <span
                    className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full font-label-sm text-label-sm ${orderStatusClass(
                      orderDetail.status
                    )}`}
                  >
                    <span className="w-1.5 h-1.5 rounded-full bg-current"></span>
                    {tr(formatOrderStatus(orderDetail.status))}
                  </span>
                </div>
                <span className="font-body-sm text-body-sm text-on-surface-variant">
                  {orderDetail.created_at_label || orderDetail.created_at}
                </span>
              </div>
              <button
                type="button"
                onClick={() => setOrderDetail(null)}
                className="text-on-surface-variant hover:text-on-surface p-1 rounded-lg"
                aria-label={tr("Close order details")}
              >
                <span translate="no" className="material-symbols-outlined text-xl">close</span>
              </button>
            </div>

            <div className="p-6 flex flex-col gap-5 overflow-y-auto">
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div className="rounded-xl bg-surface-container-low p-4 flex flex-col gap-1">
                  <span className="font-label-sm text-label-sm uppercase tracking-wider text-on-surface-variant">
                    {tr("Customer")}
                  </span>
                  <span className="font-label-lg text-label-lg text-on-surface">
                    {orderDetail.customer || tr("Buyer")}
                  </span>
                  <span className="font-body-sm text-body-sm text-on-surface-variant">
                    {orderDetail.destination || tr("Address on file")}
                  </span>
                </div>
                <div className="rounded-xl bg-surface-container-low p-4 flex flex-col gap-1">
                  <span className="font-label-sm text-label-sm uppercase tracking-wider text-on-surface-variant">
                    {tr("Item")}
                  </span>
                  <span className="font-label-lg text-label-lg text-on-surface">
                    {orderDetail.part_needed || orderDetail.appliance}
                  </span>
                  <span className="font-body-sm text-body-sm text-on-surface-variant">
                    {tr("SKU:")} {orderDetail.sku || "—"} {tr("• Qty")} {orderDetail.items_count ?? 1} •{" "}
                    {formatCurrency(orderDetail.total)}
                  </span>
                </div>
              </div>

              <div className="rounded-xl border border-outline-variant/50 p-4 flex flex-col gap-4">
                <div className="flex items-start justify-between gap-3 flex-wrap">
                  <div className="flex items-center gap-3">
                    <span className="w-10 h-10 rounded-lg bg-primary-fixed text-primary flex items-center justify-center shrink-0">
                      <span translate="no" className="material-symbols-outlined text-xl">local_shipping</span>
                    </span>
                    <div className="flex flex-col">
                      <span className="font-label-sm text-label-sm uppercase tracking-wider text-on-surface-variant">
                        {tr("Transport & Carrier")}
                      </span>
                      <div className="flex items-center gap-2 flex-wrap">
                        <span className="font-label-lg text-label-lg text-on-surface">
                          {orderDetail.carrier || tr("Carrier pending")}
                        </span>
                        {orderDetail.shipment_provider === "shipstation" && (
                          <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full bg-primary-fixed text-primary font-label-sm text-[11px]">
                            ShipStation
                            {orderDetail.shipment_mode ? ` · ${orderDetail.shipment_mode}` : ""}
                          </span>
                        )}
                      </div>
                    </div>
                  </div>
                  {orderDetail.tracking_number && (
                    <div className="flex flex-col items-end">
                      <span className="font-label-sm text-label-sm uppercase tracking-wider text-on-surface-variant">
                        {tr("Tracking number")}
                      </span>
                      {orderDetail.tracking_url ? (
                        <a
                          href={orderDetail.tracking_url}
                          target="_blank"
                          rel="noreferrer"
                          className="font-mono text-label-md text-primary underline decoration-primary/40 hover:decoration-primary"
                        >
                          {orderDetail.tracking_number}
                        </a>
                      ) : (
                        <span className="font-mono text-label-md text-on-surface">
                          {orderDetail.tracking_number}
                        </span>
                      )}
                    </div>
                  )}
                </div>

                {orderDetail.fallback_reason && (
                  <div className="rounded-lg bg-tertiary-fixed/70 text-on-tertiary-fixed px-3 py-2 font-body-sm text-xs flex items-center gap-2">
                    <span translate="no" className="material-symbols-outlined text-base">warning</span>
                    <span>
                      {tr("Simulated fallback active")}: {orderDetail.fallback_reason}
                    </span>
                  </div>
                )}

                {/* Fulfillment mode selector: HoDoWo managed (ShipStation) vs Seller self-ship */}
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                  <button
                    type="button"
                    onClick={() => setEditFulfillmentChannel("hodowo_direct")}
                    className={`flex items-start gap-2.5 p-3 rounded-xl border text-left transition-colors ${
                      editFulfillmentChannel === "hodowo_direct"
                        ? "border-primary bg-primary-fixed/40 text-on-surface"
                        : "border-outline-variant/60 bg-surface-container-low/40 text-on-surface-variant hover:bg-surface-container-low"
                    }`}
                  >
                    <span translate="no" className="material-symbols-outlined text-lg text-primary mt-0.5">bolt</span>
                    <div className="flex flex-col gap-0.5">
                      <span className="font-label-md text-label-md text-on-surface">
                        {tr("Let HoDoWo manage")}
                      </span>
                      <span className="font-body-sm text-[11px] text-on-surface-variant">
                        {shipstationConfigured
                          ? tr("Auto-book via ShipStation")
                          : `${tr("ShipStation")} (${carrierMode})`}
                      </span>
                    </div>
                  </button>
                  <button
                    type="button"
                    onClick={() => setEditFulfillmentChannel("self_ship")}
                    className={`flex items-start gap-2.5 p-3 rounded-xl border text-left transition-colors ${
                      editFulfillmentChannel === "self_ship"
                        ? "border-primary bg-primary-fixed/40 text-on-surface"
                        : "border-outline-variant/60 bg-surface-container-low/40 text-on-surface-variant hover:bg-surface-container-low"
                    }`}
                  >
                    <span translate="no" className="material-symbols-outlined text-lg text-primary mt-0.5">local_shipping</span>
                    <div className="flex flex-col gap-0.5">
                      <span className="font-label-md text-label-md text-on-surface">
                        {tr("I choose the carrier")}
                      </span>
                      <span className="font-body-sm text-[11px] text-on-surface-variant">
                        {tr("GLS, UPS, DHL, SEUR, Correos...")}
                      </span>
                    </div>
                  </button>
                </div>

                {/* Editable carrier, tracking, status, ETA */}
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  <label className="flex flex-col gap-1">
                    <span className="font-label-sm text-label-sm text-on-surface-variant">
                      {tr("Delivery company")}
                    </span>
                    <select
                      value={editCarrier}
                      onChange={(e) => setEditCarrier(e.target.value)}
                      className="px-3 py-2 rounded-lg bg-surface-container-low text-on-surface font-body-sm text-body-sm focus:outline-none focus:ring-2 focus:ring-primary/40"
                    >
                      <option value="">{tr("Auto / HoDoWo chooses best")}</option>
                      {(carrierCatalog.length > 0
                        ? carrierCatalog.map((c) => c.name)
                        : ["GLS", "UPS", "DHL", "SEUR", "Correos", "FedEx", "USPS", "InPost", "Mondial Relay", "ShipStation", "Howdowo Fleet"]
                      ).map((name) => (
                        <option key={name} value={name}>
                          {name}
                        </option>
                      ))}
                    </select>
                  </label>
                  <label className="flex flex-col gap-1">
                    <span className="font-label-sm text-label-sm text-on-surface-variant">
                      {tr("Order status")}
                    </span>
                    <select
                      value={editOrderStatus}
                      onChange={(e) => setEditOrderStatus(e.target.value)}
                      className="px-3 py-2 rounded-lg bg-surface-container-low text-on-surface font-body-sm text-body-sm focus:outline-none focus:ring-2 focus:ring-primary/40"
                    >
                      <option value="Pending Dispatch">{tr("Pending Dispatch")}</option>
                      <option value="Shipped">{tr("Shipped")}</option>
                      <option value="Delivered">{tr("Delivered")}</option>
                      <option value="Returned">{tr("Returned")}</option>
                    </select>
                  </label>
                  <label className="flex flex-col gap-1">
                    <span className="font-label-sm text-label-sm text-on-surface-variant">
                      {tr("Tracking number")}
                    </span>
                    <input
                      type="text"
                      value={editTrackingNumber}
                      onChange={(e) => setEditTrackingNumber(e.target.value)}
                      placeholder={tr("e.g. GLS-123456 or 1Z999...")}
                      className="px-3 py-2 rounded-lg bg-surface-container-low text-on-surface font-mono text-body-sm focus:outline-none focus:ring-2 focus:ring-primary/40"
                    />
                  </label>
                  <label className="flex flex-col gap-1">
                    <span className="font-label-sm text-label-sm text-on-surface-variant">
                      {tr("Expected delivery")}
                    </span>
                    <input
                      type="text"
                      value={editExpectedDelivery}
                      onChange={(e) => setEditExpectedDelivery(e.target.value)}
                      placeholder={tr("e.g. Tomorrow, 12:00")}
                      className="px-3 py-2 rounded-lg bg-surface-container-low text-on-surface font-body-sm text-body-sm focus:outline-none focus:ring-2 focus:ring-primary/40"
                    />
                  </label>
                </div>

                <label className="flex flex-col gap-1">
                  <span className="font-label-sm text-label-sm text-on-surface-variant">
                    {tr("Shipping notes")}
                  </span>
                  <input
                    type="text"
                    value={editOrderNotes}
                    onChange={(e) => setEditOrderNotes(e.target.value)}
                    placeholder={tr("Optional dispatch or courier notes...")}
                    className="px-3 py-2 rounded-lg bg-surface-container-low text-on-surface font-body-sm text-body-sm focus:outline-none focus:ring-2 focus:ring-primary/40"
                  />
                </label>

                <div className="flex items-center gap-2 flex-wrap">
                  <button
                    type="button"
                    disabled={orderShippingSaving}
                    onClick={() => void handleSaveOrderShipping()}
                    className="inline-flex items-center gap-2 px-4 py-2 rounded-lg bg-primary text-on-primary font-label-md text-label-md hover:bg-primary-container transition-colors disabled:opacity-60"
                  >
                    <span translate="no" className={`material-symbols-outlined text-lg ${orderShippingSaving ? "animate-spin" : ""}`}>
                      {orderShippingSaving ? "progress_activity" : "save"}
                    </span>
                    {orderShippingSaving ? tr("Saving…") : tr("Save shipping")}
                  </button>
                  <button
                    type="button"
                    disabled={orderBookingLabel}
                    onClick={() => void handleBookOrderLabel()}
                    className="inline-flex items-center gap-2 px-4 py-2 rounded-lg bg-secondary-container text-on-secondary-fixed-variant font-label-md text-label-md hover:bg-secondary-container/80 transition-colors disabled:opacity-60"
                  >
                    <span translate="no" className={`material-symbols-outlined text-lg ${orderBookingLabel ? "animate-spin" : ""}`}>
                      {orderBookingLabel ? "progress_activity" : "confirmation_number"}
                    </span>
                    {orderBookingLabel
                      ? tr("Booking label…")
                      : editFulfillmentChannel === "hodowo_direct"
                        ? tr("Book via ShipStation")
                        : tr("Generate label")}
                  </button>
                  <button
                    type="button"
                    disabled={labelLoadingId === orderDetail.id}
                    onClick={() => void handleOrderLabel(orderDetail, "pdf")}
                    className="inline-flex items-center gap-2 px-4 py-2 rounded-lg bg-surface-container-high text-on-surface font-label-md text-label-md hover:bg-surface-container transition-colors disabled:opacity-60"
                  >
                    <span translate="no" className="material-symbols-outlined text-lg">
                      {labelLoadingId === orderDetail.id ? "progress_activity" : "download"}
                    </span>
                    {labelLoadingId === orderDetail.id
                      ? tr("Preparing label…")
                      : orderDetail.has_label || orderDetail.label_url
                        ? tr("Download PDF label")
                        : tr("Print test label")}
                  </button>
                  {orderDetail.has_label && (
                    <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full bg-secondary-container text-primary font-label-sm text-label-sm">
                      <span translate="no" className="material-symbols-outlined text-sm">verified</span>
                      {tr("Carrier label ready")}
                    </span>
                  )}
                </div>
              </div>

              <div className="flex flex-col gap-3">
                <div className="flex items-center justify-between gap-3">
                  <span className="font-label-lg text-label-lg text-on-surface">
                    {tr("Tracking timeline")}
                  </span>
                  {orderDetailRefreshing && (
                    <span className="inline-flex items-center gap-1.5 font-label-sm text-label-sm text-on-surface-variant">
                      <span translate="no" className="material-symbols-outlined text-base animate-spin">
                        progress_activity
                      </span>
                      {tr("Refreshing")}
                    </span>
                  )}
                </div>

                {orderDetailError && (
                  <div className="rounded-lg bg-tertiary-fixed text-on-tertiary-fixed px-3 py-2 font-body-sm text-body-sm flex items-center gap-2">
                    <span translate="no" className="material-symbols-outlined text-base">info</span>
                    {orderDetailError}
                  </div>
                )}

                {orderDetail.tracking_events && orderDetail.tracking_events.length > 0 ? (
                  <ol className="relative border-l-2 border-outline-variant/60 ml-2 pl-5 flex flex-col gap-4">
                    {[...orderDetail.tracking_events].reverse().map((event, index) => (
                      <li key={`${event.code}-${event.at}-${index}`} className="relative">
                        <span
                          className={`absolute -left-[1.65rem] top-1 w-3 h-3 rounded-full border-2 border-surface-container-lowest ${
                            index === 0 ? "bg-primary" : "bg-outline-variant"
                          }`}
                        />
                        <p className="font-label-md text-label-md text-on-surface">
                          {event.description || tr(formatOrderStatus(event.code))}
                        </p>
                        <p className="font-body-sm text-body-sm text-on-surface-variant">
                          {[
                            event.at_label ||
                              (event.at ? new Date(event.at).toLocaleString() : ""),
                            event.location || "",
                          ]
                            .filter(Boolean)
                            .join(" · ")}
                        </p>
                      </li>
                    ))}
                  </ol>
                ) : (
                  <p className="rounded-xl bg-surface-container-low p-4 font-body-sm text-body-sm text-on-surface-variant">
                    {tr("No carrier updates yet. Tracking will appear here as soon as the carrier scans the parcel.")}
                  </p>
                )}
              </div>
            </div>

            <div className="flex items-center justify-end gap-3 px-6 py-4 border-t border-outline-variant/40 bg-surface-container-low">
              <button
                type="button"
                onClick={() => setOrderDetail(null)}
                className="px-4 py-2.5 rounded-lg bg-surface-container-high text-on-surface font-label-lg text-label-lg hover:bg-surface-container transition-colors"
              >
                {tr("Close")}
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Notification Toast */}
      {toast && (
        <div className="fixed bottom-6 right-6 z-50 bg-inverse-surface text-inverse-on-surface px-4 py-3 rounded-xl shadow-lg flex items-center gap-3">
          <span translate="no" className="material-symbols-outlined text-primary-fixed-dim text-xl">{toast.icon}</span>
          <span className="font-body-md text-body-md">{toast.message}</span>
        </div>
      )}
    </div>
  );
}
