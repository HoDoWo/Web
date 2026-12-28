import { NextRequest, NextResponse } from "next/server";

const BACKEND_URL =
  process.env.HODOWO_BACKEND_URL?.replace(/\/+$/, "") || "http://localhost:8000";

type RangeKey = "7d" | "30d" | "90d" | "12m";

type BackendOrder = {
  id?: string;
  appliance?: string;
  part_needed?: string;
  sku?: string;
  customer?: string;
  destination?: string;
  total?: number | string;
  status?: string;
  status_key?: string;
  status_label?: string;
  fulfillment_channel?: string;
  fulfillment_label?: string;
  carrier?: string;
  tracking_number?: string;
  created_at?: string | number;
  created_at_label?: string;
};

type BackendProduct = {
  id?: string;
  title?: string;
  sku?: string;
  stock?: number;
  price?: number;
  status?: string;
  image_url?: string;
  error_codes?: Array<{ code?: string; description?: string }>;
};

type BackendKPIs = {
  total_listings?: number;
  active_count?: number;
  draft_count?: number;
  low_stock_count?: number;
  out_of_stock_count?: number;
  total_stock_units?: number;
  store_rating?: number;
  review_count?: number;
};

const RANGE_LABELS: Record<RangeKey, string> = {
  "7d": "Last 7 days",
  "30d": "Last 30 days",
  "90d": "Last 90 days",
  "12m": "Last 12 months",
};

function orderStatusKey(order: BackendOrder): string {
  if (order.status_key) return order.status_key;
  const status = String(order.status ?? "").trim().toLowerCase();
  if (/return|refund|cancel/.test(status)) return "returned";
  if (/pending|processing|placed|awaiting|on hold|paid/.test(status)) return "pending";
  if (/deliver|complete|received/.test(status)) return "delivered";
  if (/dispatch|ship|transit|out for delivery/.test(status)) return "shipped";
  return "pending";
}

function normalizeRange(raw: string | null): RangeKey {
  return raw === "7d" || raw === "90d" || raw === "12m" ? raw : "30d";
}

function startOfDay(date: Date): Date {
  return new Date(date.getFullYear(), date.getMonth(), date.getDate());
}

function addDays(date: Date, days: number): Date {
  return new Date(date.getFullYear(), date.getMonth(), date.getDate() + days);
}

function parseOrderDate(raw: string | number | undefined, now: Date): Date | null {
  if (raw === undefined || raw === null) return null;
  const value = String(raw).trim();
  if (!value) return null;

  if (/^\d+(?:\.\d+)?$/.test(value)) {
    const numeric = Number(value);
    const milliseconds =
      numeric > 1e12 ? numeric : numeric > 1e9 ? numeric * 1000 : Number.NaN;
    if (Number.isFinite(milliseconds)) return new Date(milliseconds);
  }

  const parsed = Date.parse(value);
  if (!Number.isNaN(parsed)) return new Date(parsed);

  const today = /^today(?:\s*,\s*(\d{1,2}):(\d{2}))?/i.exec(value);
  if (today) {
    const date = new Date(now);
    if (today[1] && today[2]) {
      date.setHours(Number(today[1]), Number(today[2]), 0, 0);
    }
    return date;
  }

  if (/^yesterday/i.test(value)) {
    const date = addDays(now, -1);
    date.setHours(12, 0, 0, 0);
    return date;
  }

  return null;
}

type Bucket = {
  label: string;
  start: Date;
  end: Date;
  revenue: number;
  orders: number;
};

function buildBuckets(range: RangeKey, now: Date): Bucket[] {
  if (range === "7d") {
    const first = addDays(startOfDay(now), -6);
    return Array.from({ length: 7 }, (_, index) => {
      const start = addDays(first, index);
      const end = addDays(start, 1);
      return {
        label: start.toLocaleDateString("en-US", { weekday: "short" }),
        start,
        end,
        revenue: 0,
        orders: 0,
      };
    });
  }

  if (range === "30d") {
    const first = addDays(startOfDay(now), -29);
    return Array.from({ length: 6 }, (_, index) => {
      const start = addDays(first, index * 5);
      const end = addDays(start, 5);
      return {
        label: start.toLocaleDateString("en-US", { month: "short", day: "numeric" }),
        start,
        end,
        revenue: 0,
        orders: 0,
      };
    });
  }

  if (range === "90d") {
    const first = addDays(startOfDay(now), -90);
    return Array.from({ length: 13 }, (_, index) => {
      const start = addDays(first, index * 7);
      const end = addDays(start, 7);
      return {
        label: start.toLocaleDateString("en-US", { month: "short", day: "numeric" }),
        start,
        end,
        revenue: 0,
        orders: 0,
      };
    });
  }

  const monthStart = new Date(now.getFullYear(), now.getMonth() - 11, 1);
  return Array.from({ length: 12 }, (_, index) => {
    const start = new Date(monthStart.getFullYear(), monthStart.getMonth() + index, 1);
    const end = new Date(start.getFullYear(), start.getMonth() + 1, 1);
    return {
      label: start.toLocaleDateString("en-US", { month: "short" }),
      start,
      end,
      revenue: 0,
      orders: 0,
    };
  });
}

function rangeStart(range: RangeKey, now: Date): Date {
  if (range === "7d") return addDays(startOfDay(now), -6);
  if (range === "30d") return addDays(startOfDay(now), -29);
  if (range === "90d") return addDays(startOfDay(now), -90);
  return new Date(now.getFullYear(), now.getMonth() - 11, 1);
}

function orderTotal(order: BackendOrder): number {
  const total = Number(order.total);
  return Number.isFinite(total) ? total : 0;
}

function round(value: number, digits = 2): number {
  const factor = 10 ** digits;
  return Math.round(value * factor) / factor;
}

function deltaPercent(current: number, previous: number): number | null {
  if (previous <= 0) return null;
  return round(((current - previous) / previous) * 100, 1);
}

function displayOrderDate(date: Date | null, raw: string | number | undefined): string {
  if (date) {
    const now = new Date();
    const sameDay =
      date.getFullYear() === now.getFullYear() &&
      date.getMonth() === now.getMonth() &&
      date.getDate() === now.getDate();
    return date.toLocaleDateString("en-US", {
      month: "short",
      day: "numeric",
      ...(sameDay ? { hour: "numeric", minute: "2-digit" } : {}),
    });
  }
  return raw === undefined || raw === null ? "—" : String(raw);
}

export async function GET(req: NextRequest) {
  const companyId =
    req.nextUrl.searchParams.get("company_id")?.trim() || "bosch-home-appliances";
  const range = normalizeRange(req.nextUrl.searchParams.get("range"));

  const headers: Record<string, string> = {};
  const authorization = req.headers.get("authorization");
  if (authorization) headers.authorization = authorization;

  const query = `company_id=${encodeURIComponent(companyId)}`;

  try {
    // Check the company's partner-tier entitlements before computing the
    // overview so restricted tiers cannot read the data from this route.
    const entitlementsResponse = await fetch(
      `${BACKEND_URL}/api/sellers/entitlements?${query}`,
      { headers, cache: "no-store" }
    );

    if (!entitlementsResponse.ok) {
      if (
        entitlementsResponse.status === 401 ||
        entitlementsResponse.status === 403
      ) {
        const payload = (await entitlementsResponse
          .json()
          .catch(() => null)) as { detail?: unknown } | null;
        const detail =
          typeof payload?.detail === "string"
            ? payload.detail
            : "Seller authentication required.";
        return NextResponse.json({ error: detail }, { status: entitlementsResponse.status });
      }
      return NextResponse.json(
        { error: "The seller analytics service is unavailable." },
        { status: 502 }
      );
    }

    const entitlements = (await entitlementsResponse.json()) as {
      benefits?: Record<string, boolean>;
    };
    const benefits = entitlements.benefits ?? {};
    if (benefits.overview === false) {
      return NextResponse.json(
        {
          error:
            "Overview analytics are restricted for your partner tier.",
          code: "tier_restricted",
        },
        { status: 403 }
      );
    }
    const aiDemandAllowed = benefits.ai_diagnostic_demand !== false;

    const [productsResponse, ordersResponse] = await Promise.all([
      fetch(`${BACKEND_URL}/api/sellers/products?${query}`, {
        headers,
        cache: "no-store",
      }),
      fetch(`${BACKEND_URL}/api/sellers/orders?${query}`, {
        headers,
        cache: "no-store",
      }),
    ]);

    if (!productsResponse.ok || !ordersResponse.ok) {
      const failed = [productsResponse, ordersResponse].find(
        (response) => !response.ok
      );
      const status = failed?.status;
      if (status === 401 || status === 403) {
        const payload = (await failed
          ?.json()
          .catch(() => null)) as { detail?: unknown } | null;
        const detail =
          typeof payload?.detail === "string"
            ? payload.detail
            : "Seller authentication required.";
        return NextResponse.json({ error: detail }, { status });
      }
      return NextResponse.json(
        { error: "The seller analytics service is unavailable." },
        { status: 502 }
      );
    }

    const productsPayload = (await productsResponse.json()) as {
      products?: BackendProduct[];
      kpis?: BackendKPIs;
    };
    const ordersPayload = (await ordersResponse.json()) as {
      orders?: BackendOrder[];
    };

    const products = Array.isArray(productsPayload.products)
      ? productsPayload.products
      : [];
    const orders = Array.isArray(ordersPayload.orders) ? ordersPayload.orders : [];
    const kpis = productsPayload.kpis ?? {};

    const now = new Date();
    const start = rangeStart(range, now);
    const duration = now.getTime() - start.getTime();
    const previousStart = new Date(start.getTime() - duration);

    const datedOrders = orders.map((order) => ({
      order,
      date: parseOrderDate(order.created_at, now),
    }));

    const currentOrders = datedOrders.filter(({ date }) => {
      const effective = date ?? now;
      return effective >= start && effective <= now;
    });

    const previousOrders = datedOrders.filter(
      ({ date }) => date !== null && date >= previousStart && date < start
    );

    const currentRevenue = currentOrders.reduce(
      (total, { order }) => total + orderTotal(order),
      0
    );
    const previousRevenue = previousOrders.reduce(
      (total, { order }) => total + orderTotal(order),
      0
    );

    const fulfilledOrders = currentOrders.filter(({ order }) =>
      ["shipped", "delivered"].includes(orderStatusKey(order))
    ).length;
    const pendingOrders = currentOrders.filter(
      ({ order }) => orderStatusKey(order) === "pending"
    ).length;

    const buckets = buildBuckets(range, now);
    for (const { order, date } of currentOrders) {
      const effective = date ?? now;
      const bucket = buckets.find(
        (candidate) => effective >= candidate.start && effective < candidate.end
      );
      if (bucket) {
        bucket.revenue += orderTotal(order);
        bucket.orders += 1;
      }
    }

    const productBySku = new Map<string, BackendProduct>();
    for (const product of products) {
      if (product.sku) productBySku.set(product.sku, product);
    }

    const demandGroups = new Map<
      string,
      { label: string; code: string; sku: string; count: number }
    >();
    for (const { order } of currentOrders) {
      const key = String(order.sku || order.part_needed || "").trim();
      if (!key) continue;
      const product = order.sku ? productBySku.get(order.sku) : undefined;
      const code = product?.error_codes?.[0]?.code ?? "";
      const label =
        String(order.part_needed || "").trim() ||
        String(product?.title || "").trim() ||
        "Unspecified part";
      const existing = demandGroups.get(key);
      if (existing) {
        existing.count += 1;
      } else {
        demandGroups.set(key, {
          label,
          code,
          sku: String(order.sku || ""),
          count: 1,
        });
      }
    }

    const demandTotal = Array.from(demandGroups.values()).reduce(
      (total, item) => total + item.count,
      0
    );
    const diagnosticDemand = Array.from(demandGroups.values())
      .sort((a, b) => b.count - a.count || a.label.localeCompare(b.label))
      .slice(0, 5)
      .map((item) => ({
        ...item,
        share: demandTotal > 0 ? round((item.count / demandTotal) * 100, 1) : 0,
      }));

    const lowStock = products
      .filter(
        (product) =>
          product.status !== "Draft" && Number(product.stock ?? 0) <= 10
      )
      .sort(
        (a, b) =>
          Number(a.stock ?? 0) - Number(b.stock ?? 0) ||
          String(a.title ?? "").localeCompare(String(b.title ?? ""))
      )
      .slice(0, 5)
      .map((product) => ({
        id: product.id ?? product.sku ?? "",
        title: product.title ?? "Untitled product",
        sku: product.sku ?? "",
        stock: Number(product.stock ?? 0),
        status: product.status ?? "Low Stock",
        price: Number(product.price ?? 0),
        image_url: product.image_url ?? "",
      }));

    const recentOrders = [...currentOrders]
      .sort((a, b) => {
        const aTime = (a.date ?? now).getTime();
        const bTime = (b.date ?? now).getTime();
        return bTime - aTime;
      })
      .slice(0, 6)
      .map(({ order, date }) => ({
        id: order.id ?? "",
        appliance: order.appliance ?? "",
        part_needed: order.part_needed ?? "",
        sku: order.sku ?? "",
        customer: order.customer ?? "",
        total: orderTotal(order),
        status: order.status ?? "Pending Dispatch",
        fulfillment_channel: order.fulfillment_channel ?? "hodowo_direct",
        fulfillment_label: order.fulfillment_label ?? "",
        carrier: order.carrier ?? "",
        tracking_number: order.tracking_number ?? "",
        created_at: String(order.created_at ?? ""),
        created_at_label: displayOrderDate(date, order.created_at),
      }));

    return NextResponse.json({
      range: {
        key: range,
        label: RANGE_LABELS[range],
        start: start.toISOString(),
        end: now.toISOString(),
      },
      kpis: {
        revenue: round(currentRevenue),
        orders: currentOrders.length,
        fulfilled_orders: fulfilledOrders,
        pending_orders: pendingOrders,
        fulfillment_rate:
          currentOrders.length > 0
            ? round((fulfilledOrders / currentOrders.length) * 100, 1)
            : 0,
        average_order_value:
          currentOrders.length > 0
            ? round(currentRevenue / currentOrders.length)
            : 0,
        revenue_delta_pct: deltaPercent(currentRevenue, previousRevenue),
        orders_delta_pct: deltaPercent(
          currentOrders.length,
          previousOrders.length
        ),
        total_listings: Number(kpis.total_listings ?? products.length),
        active_count: Number(kpis.active_count ?? 0),
        draft_count: Number(kpis.draft_count ?? 0),
        low_stock_count: Number(kpis.low_stock_count ?? lowStock.length),
        out_of_stock_count: Number(kpis.out_of_stock_count ?? 0),
        total_stock_units: Number(kpis.total_stock_units ?? 0),
        store_rating: Number(kpis.store_rating ?? 0),
        review_count: Number(kpis.review_count ?? 0),
      },
      series: buckets.map((bucket) => ({
        label: bucket.label,
        revenue: round(bucket.revenue),
        orders: bucket.orders,
      })),
      recent_orders: recentOrders,
      low_stock: lowStock,
      diagnostic_demand: aiDemandAllowed ? diagnosticDemand : [],
      ai_demand_restricted: !aiDemandAllowed,
    });
  } catch {
    return NextResponse.json(
      { error: "Could not reach the seller analytics service." },
      { status: 502 }
    );
  }
}
