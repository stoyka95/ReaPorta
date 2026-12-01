"use client";

import * as React from "react";

const STORAGE_KEY = "reaporta:viewed-listings:v1";
const HISTORY_UPDATED_EVENT = "reaporta:history-updated";
const MAX_VIEWED_ITEMS = 24;

export interface ViewedListingItem {
  id: string;
  slug: string;
  title: string;
  price: number | null;
  priceUnit: "total" | "per_month" | "per_m2_month";
  priceOnRequest: boolean;
  offerType: "sale" | "rent";
  category: "flat" | "house" | "land" | "commercial" | "other";
  city: string;
  district: string | null;
  usableArea: number | null;
  disposition: string | null;
  coverKey: string | null;
  blurDataUrl: string | null;
  viewedAt: number;
}

const VALID_PRICE_UNITS = new Set(["total", "per_month", "per_m2_month"]);
const VALID_OFFER_TYPES = new Set(["sale", "rent"]);
const VALID_CATEGORIES = new Set(["flat", "house", "land", "commercial", "other"]);

function isViewedListingItem(val: unknown): val is ViewedListingItem {
  if (!val || typeof val !== "object") return false;
  const r = val as Record<string, unknown>;
  return (
    typeof r.id === "string" &&
    r.id.length > 0 &&
    typeof r.slug === "string" &&
    r.slug.length > 0 &&
    typeof r.title === "string" &&
    r.title.length > 0 &&
    (r.price === null || (typeof r.price === "number" && Number.isFinite(r.price))) &&
    typeof r.priceUnit === "string" &&
    VALID_PRICE_UNITS.has(r.priceUnit) &&
    typeof r.priceOnRequest === "boolean" &&
    typeof r.offerType === "string" &&
    VALID_OFFER_TYPES.has(r.offerType) &&
    typeof r.category === "string" &&
    VALID_CATEGORIES.has(r.category) &&
    typeof r.city === "string" &&
    (r.district === null || typeof r.district === "string") &&
    (r.usableArea === null ||
      (typeof r.usableArea === "number" && Number.isFinite(r.usableArea))) &&
    (r.disposition === null || typeof r.disposition === "string") &&
    (r.coverKey === null || typeof r.coverKey === "string") &&
    (r.blurDataUrl === null || typeof r.blurDataUrl === "string") &&
    typeof r.viewedAt === "number" &&
    Number.isFinite(r.viewedAt)
  );
}

function sortByViewedAtDesc(items: ViewedListingItem[]): ViewedListingItem[] {
  return [...items].sort((a, b) => b.viewedAt - a.viewedAt);
}

function dispatchHistoryUpdated(): void {
  if (typeof window === "undefined") return;
  window.dispatchEvent(new CustomEvent(HISTORY_UPDATED_EVENT));
}

function writeViewedListings(items: ViewedListingItem[]): void {
  if (typeof window === "undefined") return;
  try {
    window.localStorage.setItem(STORAGE_KEY, JSON.stringify(items));
  } catch {
    // Může selhat např. v anonymním režimu nebo při plném úložišti — UI nesmí spadnout.
  }
}

export function readViewedListings(): ViewedListingItem[] {
  if (typeof window === "undefined") return [];
  try {
    const raw = window.localStorage.getItem(STORAGE_KEY);
    if (!raw) return [];
    const parsedJson: unknown = JSON.parse(raw);
    if (!Array.isArray(parsedJson)) return [];

    const validItems: ViewedListingItem[] = [];
    for (const entry of parsedJson) {
      if (isViewedListingItem(entry)) {
        validItems.push(entry);
      }
    }
    return sortByViewedAtDesc(validItems).slice(0, MAX_VIEWED_ITEMS);
  } catch {
    return [];
  }
}

export function recordViewedListing(
  item: Omit<ViewedListingItem, "viewedAt"> & { viewedAt?: number },
): ViewedListingItem[] {
  if (typeof window === "undefined") return [];

  const nextItem: ViewedListingItem = {
    id: item.id,
    slug: item.slug,
    title: item.title,
    price: item.price,
    priceUnit: item.priceUnit,
    priceOnRequest: item.priceOnRequest,
    offerType: item.offerType,
    category: item.category,
    city: item.city,
    district: item.district,
    usableArea: item.usableArea,
    disposition: item.disposition,
    coverKey: item.coverKey,
    blurDataUrl: item.blurDataUrl,
    viewedAt: item.viewedAt ?? Date.now(),
  };

  const existing = readViewedListings().filter((entry) => entry.id !== nextItem.id);
  const updated = [nextItem, ...existing].slice(0, MAX_VIEWED_ITEMS);

  writeViewedListings(updated);
  dispatchHistoryUpdated();
  return updated;
}

export function removeViewedListing(id: string): ViewedListingItem[] {
  if (typeof window === "undefined") return [];
  const updated = readViewedListings().filter((entry) => entry.id !== id);
  writeViewedListings(updated);
  dispatchHistoryUpdated();
  return updated;
}

export function clearViewedListings(): void {
  if (typeof window === "undefined") return;
  try {
    window.localStorage.removeItem(STORAGE_KEY);
  } catch {
    // Ignorujeme chybu úložiště v omezeném prostředí prohlížeče.
  }
  dispatchHistoryUpdated();
}

export interface UseViewedListingsResult {
  items: ViewedListingItem[];
  removeItem: (id: string) => ViewedListingItem[];
  clearAll: () => void;
  hydrated: boolean;
}

export function useViewedListings(): UseViewedListingsResult {
  const [items, setItems] = React.useState<ViewedListingItem[]>([]);
  const [hydrated, setHydrated] = React.useState(false);

  React.useEffect(() => {
    const sync = () => {
      setItems(readViewedListings());
      setHydrated(true);
    };

    sync();

    const handleStorage = (event: StorageEvent) => {
      if (event.key === null || event.key === STORAGE_KEY) {
        sync();
      }
    };

    window.addEventListener(HISTORY_UPDATED_EVENT, sync);
    window.addEventListener("storage", handleStorage);

    return () => {
      window.removeEventListener(HISTORY_UPDATED_EVENT, sync);
      window.removeEventListener("storage", handleStorage);
    };
  }, []);

  return {
    items,
    removeItem: removeViewedListing,
    clearAll: clearViewedListings,
    hydrated,
  };
}
