import { NextRequest, NextResponse } from "next/server";

const BACKEND_URL =
  process.env.HODOWO_BACKEND_URL?.replace(/\/+$/, "") || "http://localhost:8000";

type RangeKey = "7d" | "30d" | "90d" | "ytd";

const RANGE_KEYS = new Set<RangeKey>(["7d", "30d", "90d", "ytd"]);

function normalizeRange(raw: string | null): RangeKey {
  return raw && RANGE_KEYS.has(raw as RangeKey) ? (raw as RangeKey) : "30d";
}

/**
 * Seller analytics and telemetry.
 *
 * The metrics come from the backend, which records real product views, AI
 * diagnostics/matches, return and warranty events alongside the seller's
 * products and orders. This route only forwards the authenticated request so
 * the dashboard never renders a metric the backend did not compute.
 */
export async function GET(req: NextRequest) {
  const companyId =
    req.nextUrl.searchParams.get("company_id")?.trim() || "bosch-home-appliances";
  const range = normalizeRange(req.nextUrl.searchParams.get("range"));

  const headers: Record<string, string> = {};
  const authorization = req.headers.get("authorization");
  if (authorization) headers.authorization = authorization;

  const query = new URLSearchParams({ company_id: companyId, range }).toString();

  try {
    const response = await fetch(`${BACKEND_URL}/api/sellers/analytics?${query}`, {
      headers,
      cache: "no-store",
    });

    if (!response.ok) {
      if (response.status === 401 || response.status === 403) {
        const errorPayload = (await response
          .json()
          .catch(() => null)) as { detail?: unknown } | null;
        const detail =
          typeof errorPayload?.detail === "string"
            ? errorPayload.detail
            : response.status === 403
              ? "Analytics access is restricted for your partner tier."
              : "Seller authentication required.";
        return NextResponse.json(
          {
            error: detail,
            ...(response.status === 403 ? { code: "tier_restricted" } : {}),
          },
          { status: response.status }
        );
      }
      return NextResponse.json(
        { error: "The seller analytics service is unavailable." },
        { status: 502 }
      );
    }

    const payload = (await response.json()) as Record<string, unknown> | null;
    if (!payload || typeof payload !== "object" || !payload.kpis) {
      return NextResponse.json(
        { error: "The seller analytics service returned an unexpected response." },
        { status: 502 }
      );
    }

    return NextResponse.json(payload);
  } catch {
    return NextResponse.json(
      { error: "Could not reach the seller analytics service." },
      { status: 502 }
    );
  }
}
