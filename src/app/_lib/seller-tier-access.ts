/**
 * Partner tier plans and Seller Central feature entitlements.
 *
 * The backend returns the same `benefits` map on the company session
 * (`GET /api/sellers/entitlements`, login, and tier updates). The local matrix
 * keeps the UI correct for older cached sessions and before the session is
 * refreshed, while API routes always enforce the backend copy.
 */

export type SellerTier = 1 | 2 | 3;

export const SELLER_FEATURES = [
  "overview",
  "inventory",
  "add_product",
  "orders",
  "analytics",
  "ai_diagnostic_demand",
] as const;

export type SellerFeature = (typeof SELLER_FEATURES)[number];
export type SellerBenefits = Record<SellerFeature, boolean>;

export type SellerTierPlan = {
  tier: SellerTier;
  name: string;
  monthlyPriceUsd: number;
  /** Commission as a fraction of the sale (0.05 = 5%). */
  commissionRate: number;
  /** Commission in percentage points (5 = 5%). */
  commissionPct: number;
};

export const SELLER_TIER_PLANS: Record<SellerTier, SellerTierPlan> = {
  1: {
    tier: 1,
    name: "Tier 1 Partner",
    monthlyPriceUsd: 199,
    commissionRate: 0.05,
    commissionPct: 5,
  },
  2: {
    tier: 2,
    name: "Tier 2 Partner",
    monthlyPriceUsd: 79,
    commissionRate: 0.03,
    commissionPct: 3,
  },
  3: {
    tier: 3,
    name: "Tier 3 / Standard",
    monthlyPriceUsd: 29,
    commissionRate: 0.01,
    commissionPct: 1,
  },
};

const TIER_BENEFITS: Record<SellerTier, SellerBenefits> = {
  1: {
    overview: true,
    inventory: true,
    add_product: true,
    orders: true,
    analytics: true,
    ai_diagnostic_demand: true,
  },
  2: {
    overview: true,
    inventory: true,
    add_product: true,
    orders: true,
    analytics: true,
    ai_diagnostic_demand: false,
  },
  3: {
    overview: false,
    inventory: true,
    add_product: true,
    orders: true,
    analytics: false,
    ai_diagnostic_demand: false,
  },
};

export function normalizeSellerTier(value: unknown): SellerTier {
  const tier = Number(value);
  return tier === 1 || tier === 2 ? tier : 3;
}

export function getTierPlan(value: unknown): SellerTierPlan {
  return SELLER_TIER_PLANS[normalizeSellerTier(value)];
}

export function getTierBenefits(value: unknown): SellerBenefits {
  return { ...TIER_BENEFITS[normalizeSellerTier(value)] };
}

export type CompanyEntitlementSource = {
  partner_tier?: number | string | null;
  benefits?: Partial<Record<string, boolean>> | null;
};

/**
 * Use the server-provided benefits when present, falling back to the tier
 * matrix for any missing feature key.
 */
export function resolveCompanyBenefits(
  company: CompanyEntitlementSource | null | undefined
): SellerBenefits {
  const benefits = getTierBenefits(company?.partner_tier);
  if (!company?.benefits || typeof company.benefits !== "object") {
    return benefits;
  }
  for (const feature of SELLER_FEATURES) {
    const serverValue = company.benefits[feature];
    if (typeof serverValue === "boolean") {
      benefits[feature] = serverValue;
    }
  }
  return benefits;
}

export function companyHasFeature(
  company: CompanyEntitlementSource | null | undefined,
  feature: SellerFeature
): boolean {
  return resolveCompanyBenefits(company)[feature];
}

/** Map a Seller Central navigation view to the benefit it requires. */
export function sellerFeatureForView(view: string): SellerFeature | null {
  switch (view) {
    case "overview":
      return "overview";
    case "inventory":
      return "inventory";
    case "add-product":
      return "add_product";
    case "orders":
      return "orders";
    case "analytics":
      return "analytics";
    default:
      return null;
  }
}
