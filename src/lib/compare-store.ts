"use client";

import * as React from "react";

const COMPARE_STORAGE_KEY = "reaporta:compare-listings:v1";
const COMPARE_UPDATED_EVENT = "reaporta:compare-updated";
export const MAX_COMPARE_ITEMS = 4;

export interface CompareListingItem {
  id: string;
  slug: string;
  title: string;
  price: number | null;
  priceUnit: "total" | "per_month" | "per_m2_month";
  priceOnRequest: boolean;
  pricePerM2: number | null;
  offerType: "sale" | "rent";
  category: "flat" | "house" | "land" | "commercial" | "other";
  city: string;
  district: string | null;
  usableArea: number | null;
  disposition: string | null;
  condition: string | null;
  energyClass: string | null;
  amenities: string[];
  coverKey: string | null;
  blurDataUrl: string | null;
}

const VALID_PRICE_UNITS = new Set(["total", "per_month", "per_m2_month"]);
const VALID_OFFER_TYPES = new Set(["sale", "rent"]);
const VALID_CATEGORIES = new Set(["flat", "house", "land", "commercial", "other"]);

function isCompareListingItem(val: unknown): val is CompareListingItem {
  if (!val || typeof val !== "object") return false;
  const r = val as Record<string, unknown>;
  return (
    typeof r.id === "string" &&
    r.id.length > 0 &&
    typeof r.slug === "string" &&
    r.slug.length > 0 &&
    typeof r.title === "string" &&
    (r.price === null || (typeof r.price === "number" && Number.isFinite(r.price))) &&
    typeof r.priceUnit === "string" &&
    VALID_PRICE_UNITS.has(r.priceUnit) &&
    typeof r.priceOnRequest === "boolean" &&
    (r.pricePerM2 === null ||
      (typeof r.pricePerM2 === "number" && Number.isFinite(r.pricePerM2))) &&
    typeof r.offerType === "string" &&
    VALID_OFFER_TYPES.has(r.offerType) &&
    typeof r.category === "string" &&
    VALID_CATEGORIES.has(r.category) &&
    typeof r.city === "string" &&
    (r.district === null || typeof r.district === "string") &&
    (r.usableArea === null ||
      (typeof r.usableArea === "number" && Number.isFinite(r.usableArea))) &&
    (r.disposition === null || typeof r.disposition === "string") &&
    (r.condition === null || typeof r.condition === "string") &&
    (r.energyClass === null || typeof r.energyClass === "string") &&
    Array.isArray(r.amenities) &&
    r.amenities.every((a) => typeof a === "string") &&
    (r.coverKey === null || typeof r.coverKey === "string") &&
    (r.blurDataUrl === null || typeof r.blurDataUrl === "string")
  );
}

function dispatchCompareUpdated(): void {
  if (typeof window === "undefined") return;
  window.dispatchEvent(new CustomEvent(COMPARE_UPDATED_EVENT));
}

function writeCompareListings(items: CompareListingItem[]): void {
  if (typeof window === "undefined") return;
  try {
    window.localStorage.setItem(COMPARE_STORAGE_KEY, JSON.stringify(items));
  } catch {
    // Úložiště může být nedostupné v privátním režimu.
  }
}

export function readCompareListings(): CompareListingItem[] {
  if (typeof window === "undefined") return [];
  try {
    const raw = window.localStorage.getItem(COMPARE_STORAGE_KEY);
    if (!raw) return [];
    const parsed: unknown = JSON.parse(raw);
    if (!Array.isArray(parsed)) return [];
    return parsed.filter(isCompareListingItem).slice(0, MAX_COMPARE_ITEMS);
  } catch {
    return [];
  }
}

export function toggleCompareListing(item: CompareListingItem): {
  status: "added" | "removed" | "limit_reached";
  items: CompareListingItem[];
} {
  if (typeof window === "undefined") return { status: "added", items: [] };
  const current = readCompareListings();
  const exists = current.some((entry) => entry.id === item.id);

  if (exists) {
    const updated = current.filter((entry) => entry.id !== item.id);
    writeCompareListings(updated);
    dispatchCompareUpdated();
    return { status: "removed", items: updated };
  }

  if (current.length >= MAX_COMPARE_ITEMS) {
    return { status: "limit_reached", items: current };
  }

  const updated = [...current, item];
  writeCompareListings(updated);
  dispatchCompareUpdated();
  return { status: "added", items: updated };
}

export function removeCompareListing(id: string): CompareListingItem[] {
  if (typeof window === "undefined") return [];
  const updated = readCompareListings().filter((entry) => entry.id !== id);
  writeCompareListings(updated);
  dispatchCompareUpdated();
  return updated;
}

export function clearCompareListings(): void {
  if (typeof window === "undefined") return;
  try {
    window.localStorage.removeItem(COMPARE_STORAGE_KEY);
  } catch {
    // Ignorujeme chybu úložiště.
  }
  dispatchCompareUpdated();
}

export function useCompareListings() {
  const [items, setItems] = React.useState<CompareListingItem[]>([]);
  const [hydrated, setHydrated] = React.useState(false);

  React.useEffect(() => {
    const sync = () => {
      setItems(readCompareListings());
      setHydrated(true);
    };
    sync();

    const handleStorage = (event: StorageEvent) => {
      if (event.key === null || event.key === COMPARE_STORAGE_KEY) {
        sync();
      }
    };

    window.addEventListener(COMPARE_UPDATED_EVENT, sync);
    window.addEventListener("storage", handleStorage);
    return () => {
      window.removeEventListener(COMPARE_UPDATED_EVENT, sync);
      window.removeEventListener("storage", handleStorage);
    };
  }, []);

  const isCompared = React.useCallback(
    (id: string) => items.some((entry) => entry.id === id),
    [items],
  );

  return {
    items,
    hydrated,
    isCompared,
    toggleItem: toggleCompareListing,
    removeItem: removeCompareListing,
    clearAll: clearCompareListings,
  };
}
