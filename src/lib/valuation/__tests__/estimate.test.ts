import { describe, expect, it } from "vitest";
import { estimateListingPrice } from "../estimate";
import { buildEstimatedPoiSummary, haversineMeters } from "../nearby-poi";

describe("Price Valuation Engine", () => {
  const praguePoi = buildEstimatedPoiSummary(50.0755, 14.4378, "Praha");

  it("classifies a significantly cheaper listing as 'low' (Výhodná cena)", () => {
    const result = estimateListingPrice({
      offerType: "sale",
      category: "flat",
      price: 5_200_000,
      priceUnit: "total",
      priceOnRequest: false,
      usableArea: 65,
      landArea: null,
      condition: "after_renovation",
      energyClass: "B",
      amenities: ["balcony", "elevator", "cellar"],
      areaMedianPricePerM2: 110_000,
      comparablesCount: 28,
      areaScopeLabel: "Praha 4",
      poi: praguePoi,
    });

    expect(result).not.toBeNull();
    expect(result!.verdict).toBe("low");
    expect(result!.diffPercent).toBeLessThan(-7);
    expect(result!.estimatedPrice).toBeGreaterThan(result!.actualPrice);
    expect(result!.factors.length).toBeGreaterThanOrEqual(3);
  });

  it("classifies a significantly overpriced listing as 'high'", () => {
    const result = estimateListingPrice({
      offerType: "sale",
      category: "flat",
      price: 9_800_000,
      priceUnit: "total",
      priceOnRequest: false,
      usableArea: 65,
      landArea: null,
      condition: "before_renovation",
      energyClass: "F",
      amenities: [],
      areaMedianPricePerM2: 105_000,
      comparablesCount: 22,
      areaScopeLabel: "Brno",
      poi: buildEstimatedPoiSummary(49.1951, 16.6068, "Brno"),
    });

    expect(result).not.toBeNull();
    expect(result!.verdict).toBe("high");
    expect(result!.diffPercent).toBeGreaterThan(7);
  });

  it("returns null when price is on request or area is missing", () => {
    const result = estimateListingPrice({
      offerType: "sale",
      category: "flat",
      price: null,
      priceUnit: "total",
      priceOnRequest: true,
      usableArea: 70,
      landArea: null,
      condition: "good",
      energyClass: "C",
      amenities: [],
      areaMedianPricePerM2: 95_000,
      comparablesCount: 12,
      areaScopeLabel: "Plzeň",
      poi: praguePoi,
    });

    expect(result).toBeNull();
  });

  it("computes accurate Haversine distances in meters", () => {
    // Václavské náměstí -> Staroměstské náměstí (~750 m)
    const d = haversineMeters(50.0813, 14.427, 50.0875, 14.4213);
    expect(d).toBeGreaterThan(700);
    expect(d).toBeLessThan(900);
  });
});
