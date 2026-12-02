import type { NearbyPoiSummary } from "./nearby-poi";

export type PriceVerdict = "low" | "fair" | "high";

export interface ValuationFactor {
  key: "condition" | "energy" | "amenities" | "location_poi" | "area_size";
  label: string;
  impactPercent: number;
  detail: string;
}

export interface ValuationInput {
  offerType: "sale" | "rent";
  category: "flat" | "house" | "land" | "commercial" | "other";
  price: number | null;
  priceUnit: "total" | "per_month" | "per_m2_month";
  priceOnRequest: boolean;
  usableArea: number | null;
  landArea: number | null;
  condition: string | null;
  energyClass: string | null;
  amenities: string[];
  areaMedianPricePerM2: number | null;
  comparablesCount: number;
  areaScopeLabel: string;
  poi: NearbyPoiSummary;
}

export interface PriceValuationResult {
  available: boolean;
  verdict: PriceVerdict;
  actualPrice: number;
  actualPricePerM2: number;
  estimatedPrice: number;
  estimatedPricePerM2: number;
  rangeLow: number;
  rangeHigh: number;
  diffAmount: number;
  diffPercent: number;
  gaugePosition: number; // 0 (velmi nízká) .. 50 (přesně odhad) .. 100 (velmi vysoká)
  areaMedianPricePerM2: number;
  comparablesCount: number;
  areaScopeLabel: string;
  factors: ValuationFactor[];
  poi: NearbyPoiSummary;
}

const CONDITION_MULTIPLIER: Record<string, { pct: number; label: string }> = {
  new_build: { pct: 12, label: "Novostavba" },
  after_renovation: { pct: 7, label: "Po rekonstrukci" },
  project: { pct: 5, label: "Projekt" },
  under_construction: { pct: 4, label: "Ve výstavbě" },
  very_good: { pct: 3, label: "Velmi dobrý stav" },
  good: { pct: 0, label: "Dobrý stav" },
  before_renovation: { pct: -14, label: "Před rekonstrukcí" },
  demolition: { pct: -30, label: "K demolici" },
};

const ENERGY_MULTIPLIER: Record<string, number> = {
  A: 5,
  B: 3,
  C: 1,
  D: 0,
  E: -2,
  F: -4,
  G: -6,
};

const AMENITY_BONUS: Record<string, number> = {
  terrace: 4,
  garden: 4,
  garage: 4,
  balcony: 2.5,
  loggia: 2.5,
  elevator: 2.5,
  parking: 2,
  ac: 2,
  cellar: 1.5,
  barrier_free: 1.5,
  pool: 3,
  fireplace: 1.5,
};

/**
 * Čistý, deterministický model ocenění nemovitosti podle lokality (medián Kč/m²),
 * stavu, PENB, vybavení, velikosti plochy a občanské vybavenosti / MHD z mapy.
 */
export function estimateListingPrice(input: ValuationInput): PriceValuationResult | null {
  const area = input.category === "land" ? input.landArea : (input.usableArea ?? input.landArea);

  if (
    input.priceOnRequest ||
    input.price === null ||
    input.price <= 0 ||
    area === null ||
    area <= 0 ||
    input.areaMedianPricePerM2 === null ||
    input.areaMedianPricePerM2 <= 0
  ) {
    return null;
  }

  const actualPrice = input.price;
  const actualPricePerM2 = Math.round(actualPrice / area);
  const factors: ValuationFactor[] = [];

  // 1. Stav nemovitosti
  const condEntry = input.condition ? CONDITION_MULTIPLIER[input.condition] : undefined;
  const condPct = condEntry ? condEntry.pct : 0;
  if (condEntry) {
    factors.push({
      key: "condition",
      label: "Stav nemovitosti",
      impactPercent: condPct,
      detail: condEntry.label,
    });
  }

  // 2. Energetická třída (PENB)
  const energyPct = input.energyClass ? (ENERGY_MULTIPLIER[input.energyClass] ?? 0) : 0;
  if (input.energyClass) {
    factors.push({
      key: "energy",
      label: "Energetická náročnost",
      impactPercent: energyPct,
      detail: `PENB ${input.energyClass}`,
    });
  }

  // 3. Vybavení (balkon, garáž, výtah, terasa, sklep...)
  const rawAmenityPct = input.amenities.reduce((sum, a) => sum + (AMENITY_BONUS[a] ?? 0.5), 0);
  // Střední nabídka má ~2–3 prvky (~4,5 %), odchylku měříme vůči mediánu vybavení
  const amenityPct = Number(Math.max(-3, Math.min(12, rawAmenityPct - 4)).toFixed(1));
  factors.push({
    key: "amenities",
    label: "Vybavení objektu",
    impactPercent: amenityPct,
    detail:
      input.amenities.length > 0
        ? `${input.amenities.length} prvků výbavy`
        : "Bez nadstandardního vybavení",
  });

  // 4. Občanská vybavenost a doprava v okolí z mapy (POI score 0..100, baseline = 58)
  const poiDelta = Number(
    Math.max(-7, Math.min(10, ((input.poi.locationScore - 58) / 42) * 10)).toFixed(1),
  );
  const poiParts: string[] = [];
  if (input.poi.nearest.metro) poiParts.push(`metro ${input.poi.nearest.metro.distanceM} m`);
  if (input.poi.nearest.tram) poiParts.push(`tramvaj ${input.poi.nearest.tram.distanceM} m`);
  if (input.poi.nearest.shop) poiParts.push(`obchody ${input.poi.nearest.shop.distanceM} m`);
  if (input.poi.nearest.health)
    poiParts.push(`zdravotnictví ${input.poi.nearest.health.distanceM} m`);
  factors.push({
    key: "location_poi",
    label: "Doprava a okolí z mapy",
    impactPercent: poiDelta,
    detail:
      poiParts.length > 0
        ? `Skóre ${input.poi.locationScore}/100 (${poiParts.slice(0, 2).join(", ")})`
        : `Skóre lokality ${input.poi.locationScore}/100`,
  });

  // 5. Křivka velikosti plochy (menší byty mívají vyšší Kč/m², velké nižší)
  let sizePct = 0;
  if (input.category === "flat") {
    if (area <= 38) sizePct = 5;
    else if (area <= 52) sizePct = 2;
    else if (area >= 110) sizePct = -5;
    else if (area >= 85) sizePct = -2.5;
  } else if (input.category === "house") {
    if (area >= 220) sizePct = -5;
    else if (area <= 105) sizePct = 3;
  }
  if (sizePct !== 0) {
    factors.push({
      key: "area_size",
      label: "Velikost plochy",
      impactPercent: sizePct,
      detail: `${Math.round(area)} m²`,
    });
  }

  const totalPct = condPct + energyPct + amenityPct + poiDelta + sizePct;
  const clampedMultiplier = Math.max(0.65, Math.min(1.45, 1 + totalPct / 100));

  const estimatedPricePerM2 = Math.round(input.areaMedianPricePerM2 * clampedMultiplier);
  const roundStep = input.offerType === "rent" ? 500 : 10000;
  const estimatedPrice = Math.max(
    roundStep,
    Math.round((estimatedPricePerM2 * area) / roundStep) * roundStep,
  );
  const rangeLow = Math.round((estimatedPrice * 0.92) / roundStep) * roundStep;
  const rangeHigh = Math.round((estimatedPrice * 1.08) / roundStep) * roundStep;

  const diffAmount = actualPrice - estimatedPrice;
  const diffPercent = Number(((diffAmount / estimatedPrice) * 100).toFixed(1));

  let verdict: PriceVerdict = "fair";
  if (diffPercent <= -7) verdict = "low";
  else if (diffPercent >= 7) verdict = "high";

  // Pozice ukazatele 0..100 (mapujeme -25 % .. +25 % na 5 .. 95)
  const gaugePosition = Math.max(4, Math.min(96, Math.round(50 + (diffPercent / 25) * 45)));

  return {
    available: true,
    verdict,
    actualPrice,
    actualPricePerM2,
    estimatedPrice,
    estimatedPricePerM2,
    rangeLow,
    rangeHigh,
    diffAmount,
    diffPercent,
    gaugePosition,
    areaMedianPricePerM2: Math.round(input.areaMedianPricePerM2),
    comparablesCount: input.comparablesCount,
    areaScopeLabel: input.areaScopeLabel,
    factors,
    poi: input.poi,
  };
}
