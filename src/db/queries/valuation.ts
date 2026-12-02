import { and, eq, gt, isNotNull, ne, sql } from "drizzle-orm";
import { getDb } from "@/db/client";
import { listings, locations } from "@/db/schema";
import { estimateListingPrice, type PriceValuationResult } from "@/lib/valuation/estimate";
import { fetchNearbyPois } from "@/lib/valuation/nearby-poi";

export interface AreaComparables {
  medianPricePerM2: number | null;
  count: number;
  scopeLabel: string;
}

/**
 * Vypočítá medián ceny za m² pro srovnatelné aktivní nabídky se stejným typem nabídky
 * a kategorií. Používá hierarchický fallback: přesná lokalita -> město -> celá ČR.
 */
export async function getAreaComparables(params: {
  listingId: string;
  offerType: "sale" | "rent";
  category: "flat" | "house" | "land" | "commercial" | "other";
  locationId: number;
  city: string;
  district: string | null;
}): Promise<AreaComparables> {
  const db = getDb();
  const areaExpr =
    params.category === "land"
      ? sql<number>`NULLIF(${listings.landArea}::numeric, 0)`
      : sql<number>`NULLIF(COALESCE(${listings.usableArea}, ${listings.landArea})::numeric, 0)`;

  const pricePerM2Expr = sql<number>`(${listings.price}::numeric / ${areaExpr})`;

  const baseConditions = [
    eq(listings.status, "active"),
    eq(listings.offerType, params.offerType),
    eq(listings.category, params.category),
    eq(listings.priceOnRequest, false),
    isNotNull(listings.price),
    gt(listings.price, "0"),
    ne(listings.id, params.listingId),
    sql`${areaExpr} IS NOT NULL`,
  ];

  // 1. Přesná lokalita (městská část / obec)
  const locRes = await db
    .select({
      count: sql<number>`count(*)::int`,
      median: sql<number | null>`percentile_cont(0.5) WITHIN GROUP (ORDER BY ${pricePerM2Expr})`,
    })
    .from(listings)
    .where(and(...baseConditions, eq(listings.locationId, params.locationId)));

  if ((locRes[0]?.count ?? 0) >= 5 && locRes[0]?.median) {
    return {
      medianPricePerM2: Number(locRes[0].median),
      count: locRes[0].count,
      scopeLabel: params.district ?? params.city,
    };
  }

  // 2. Stejné město
  const cityRes = await db
    .select({
      count: sql<number>`count(*)::int`,
      median: sql<number | null>`percentile_cont(0.5) WITHIN GROUP (ORDER BY ${pricePerM2Expr})`,
    })
    .from(listings)
    .where(and(...baseConditions, eq(listings.city, params.city)));

  if ((cityRes[0]?.count ?? 0) >= 5 && cityRes[0]?.median) {
    return {
      medianPricePerM2: Number(cityRes[0].median),
      count: cityRes[0].count,
      scopeLabel: params.city,
    };
  }

  // 3. Celorepublikový srovnatelný průměr/medián pro daný typ a kategorii
  const natRes = await db
    .select({
      count: sql<number>`count(*)::int`,
      median: sql<number | null>`percentile_cont(0.5) WITHIN GROUP (ORDER BY ${pricePerM2Expr})`,
    })
    .from(listings)
    .where(and(...baseConditions));

  if ((natRes[0]?.count ?? 0) > 0 && natRes[0]?.median) {
    return {
      medianPricePerM2: Number(natRes[0].median),
      count: natRes[0].count,
      scopeLabel: "Česká republika",
    };
  }

  return { medianPricePerM2: null, count: 0, scopeLabel: params.city };
}

export async function valuateListingById(
  listingId: string,
  options?: { allowNetworkPoi?: boolean },
): Promise<PriceValuationResult | null> {
  const db = getDb();
  const rows = await db
    .select({
      listing: listings,
      location: locations,
    })
    .from(listings)
    .innerJoin(locations, eq(listings.locationId, locations.id))
    .where(eq(listings.id, listingId))
    .limit(1);

  const found = rows[0];
  if (!found) return null;
  const l = found.listing;

  const [comparables, poi] = await Promise.all([
    getAreaComparables({
      listingId: l.id,
      offerType: l.offerType,
      category: l.category,
      locationId: l.locationId,
      city: l.city,
      district: l.district,
    }),
    fetchNearbyPois({
      lat: l.lat,
      lng: l.lng,
      city: l.city,
      allowNetwork: options?.allowNetworkPoi ?? true,
    }),
  ]);

  return estimateListingPrice({
    offerType: l.offerType,
    category: l.category,
    price: l.price !== null ? Number(l.price) : null,
    priceUnit: l.priceUnit,
    priceOnRequest: l.priceOnRequest,
    usableArea: l.usableArea !== null ? Number(l.usableArea) : null,
    landArea: l.landArea !== null ? Number(l.landArea) : null,
    condition: l.condition,
    energyClass: l.energyClass,
    amenities: l.amenities,
    areaMedianPricePerM2: comparables.medianPricePerM2,
    comparablesCount: comparables.count,
    areaScopeLabel: comparables.scopeLabel,
    poi,
  });
}
