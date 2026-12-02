import fs from "node:fs";
import path from "node:path";

export type PoiCategory = "metro" | "tram" | "bus" | "shop" | "health" | "school" | "park";

export interface NearbyPoiItem {
  category: PoiCategory;
  name: string;
  distanceM: number;
  walkMinutes: number;
}

export interface NearbyPoiSummary {
  source: "osm" | "estimated";
  radiusM: number;
  locationScore: number; // 0..100
  counts: Record<PoiCategory, number>;
  nearest: Partial<Record<PoiCategory, NearbyPoiItem>>;
  fetchedAt: string;
}

interface OverpassElement {
  type: "node" | "way" | "relation";
  lat?: number;
  lon?: number;
  center?: { lat: number; lon: number };
  tags?: Record<string, string>;
}

const OVERPASS_URL = "https://overpass-api.de/api/interpreter";
const CACHE_TTL_MS = 7 * 24 * 60 * 60 * 1000; // 7 dní
const DEFAULT_RADIUS_M = 900;

const memoryCache = new Map<string, { expiresAt: number; summary: NearbyPoiSummary }>();
let diskCacheLoaded = false;

function getCacheFilePath(): string {
  return path.join(process.cwd(), ".cache", "poi-cache.json");
}

function cacheKey(lat: number, lng: number, radiusM: number): string {
  // Zaokrouhlení na 3 desetinná místa (~110 m mřížka) pro sdílení cache v okolí
  return `${lat.toFixed(3)},${lng.toFixed(3)}:${radiusM}`;
}

function loadDiskCacheOnce(): void {
  if (diskCacheLoaded) return;
  diskCacheLoaded = true;
  try {
    const file = getCacheFilePath();
    if (!fs.existsSync(file)) return;
    const raw = JSON.parse(fs.readFileSync(file, "utf8")) as Record<
      string,
      { expiresAt: number; summary: NearbyPoiSummary }
    >;
    const now = Date.now();
    for (const [k, v] of Object.entries(raw)) {
      if (v && v.expiresAt > now && v.summary) {
        memoryCache.set(k, v);
      }
    }
  } catch {
    // Cache na disku je volitelná
  }
}

function persistDiskCache(): void {
  try {
    const file = getCacheFilePath();
    fs.mkdirSync(path.dirname(file), { recursive: true });
    const obj: Record<string, { expiresAt: number; summary: NearbyPoiSummary }> = {};
    const now = Date.now();
    for (const [k, v] of memoryCache.entries()) {
      if (v.expiresAt > now) obj[k] = v;
    }
    fs.writeFileSync(file, JSON.stringify(obj), "utf8");
  } catch {
    // V read-only prostředí tiše ignorujeme zápis cache
  }
}

export function haversineMeters(lat1: number, lng1: number, lat2: number, lng2: number): number {
  const R = 6371000;
  const toRad = (deg: number) => (deg * Math.PI) / 180;
  const dLat = toRad(lat2 - lat1);
  const dLng = toRad(lng2 - lng1);
  const a =
    Math.sin(dLat / 2) ** 2 +
    Math.cos(toRad(lat1)) * Math.cos(toRad(lat2)) * Math.sin(dLng / 2) ** 2;
  return Math.round(R * 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a)));
}

function classifyOverpassElement(tags: Record<string, string>): PoiCategory | null {
  if (tags.station === "subway" || tags.subway === "yes") return "metro";
  if (tags.railway === "tram_stop" || tags.tram === "yes") return "tram";
  if (tags.highway === "bus_stop" || tags.bus === "yes") return "bus";
  if (
    tags.shop === "supermarket" ||
    tags.shop === "convenience" ||
    tags.shop === "mall" ||
    tags.shop === "bakery"
  ) {
    return "shop";
  }
  if (
    tags.amenity === "clinic" ||
    tags.amenity === "hospital" ||
    tags.amenity === "doctors" ||
    tags.amenity === "pharmacy"
  ) {
    return "health";
  }
  if (tags.amenity === "school" || tags.amenity === "kindergarten") return "school";
  if (tags.leisure === "park" || tags.leisure === "garden") return "park";
  return null;
}

const DEFAULT_CATEGORY_NAMES: Record<PoiCategory, string> = {
  metro: "Stanice metra",
  tram: "Zastávka tramvaje",
  bus: "Zastávka autobusu",
  shop: "Obchod / potraviny",
  health: "Poliklinika / lékárna",
  school: "Škola / školka",
  park: "Park",
};

export function computeLocationScore(
  nearest: Partial<Record<PoiCategory, NearbyPoiItem>>,
  counts: Record<PoiCategory, number>,
): number {
  let score = 20; // základní skóre každé obydlené oblasti

  if (nearest.metro) {
    score += nearest.metro.distanceM <= 450 ? 24 : nearest.metro.distanceM <= 850 ? 18 : 10;
  }
  if (nearest.tram) {
    score += nearest.tram.distanceM <= 350 ? 15 : nearest.tram.distanceM <= 700 ? 11 : 6;
  }
  if (nearest.bus) {
    score += nearest.bus.distanceM <= 300 ? 10 : nearest.bus.distanceM <= 650 ? 7 : 4;
  }
  if (nearest.shop) {
    const base = nearest.shop.distanceM <= 350 ? 12 : nearest.shop.distanceM <= 700 ? 8 : 4;
    score += base + Math.min(4, counts.shop);
  }
  if (nearest.health) {
    score += nearest.health.distanceM <= 500 ? 10 : nearest.health.distanceM <= 850 ? 7 : 3;
  }
  if (nearest.school) {
    score += nearest.school.distanceM <= 550 ? 8 : 4;
  }
  if (nearest.park) {
    score += nearest.park.distanceM <= 500 ? 7 : 4;
  }

  return Math.max(10, Math.min(100, Math.round(score)));
}

/**
 * Deterministický záložní odhad občanské vybavenosti podle souřadnic a města
 * pro případ, že OpenStreetMap Overpass API není dostupné nebo v offline testech.
 */
export function buildEstimatedPoiSummary(
  lat: number,
  lng: number,
  city?: string | null,
  radiusM = DEFAULT_RADIUS_M,
): NearbyPoiSummary {
  const cityNorm = (city ?? "").toLowerCase();
  const isPrague = cityNorm.includes("praha");
  const isTramCity =
    isPrague ||
    cityNorm.includes("brno") ||
    cityNorm.includes("ostrava") ||
    cityNorm.includes("plzeň") ||
    cityNorm.includes("olomouc") ||
    cityNorm.includes("liberec") ||
    cityNorm.includes("most");
  const isMajorCity =
    isTramCity ||
    cityNorm.includes("hradec") ||
    cityNorm.includes("pardubice") ||
    cityNorm.includes("budějovice") ||
    cityNorm.includes("zlín") ||
    cityNorm.includes("kladno") ||
    cityNorm.includes("karlovy") ||
    cityNorm.includes("ústí");

  // Deterministický hash ze souřadnic
  const seed = Math.abs(Math.round(lat * 10000) * 31 + Math.round(lng * 10000) * 17);
  const pickDist = (min: number, max: number, salt: number) =>
    min + ((seed + salt * 97) % (max - min + 1));

  const counts: Record<PoiCategory, number> = {
    metro: isPrague && seed % 3 !== 0 ? 1 + (seed % 2) : 0,
    tram: isTramCity ? 1 + (seed % 4) : 0,
    bus: isMajorCity ? 2 + (seed % 5) : 1 + (seed % 3),
    shop: isMajorCity ? 3 + (seed % 7) : 1 + (seed % 3),
    health: isMajorCity ? 1 + (seed % 4) : seed % 2,
    school: isMajorCity ? 1 + (seed % 4) : 1,
    park: isMajorCity ? 1 + (seed % 3) : 1,
  };

  const nearest: Partial<Record<PoiCategory, NearbyPoiItem>> = {};
  const add = (cat: PoiCategory, min: number, max: number, salt: number, name: string) => {
    if (counts[cat] <= 0) return;
    const distanceM = pickDist(min, max, salt);
    nearest[cat] = {
      category: cat,
      name,
      distanceM,
      walkMinutes: Math.max(1, Math.round(distanceM / 80)),
    };
  };

  add("metro", 240, 780, 1, "Stanice metra v okolí");
  add("tram", 150, 560, 2, "Zastávka tramvaje v okolí");
  add("bus", 110, 460, 3, "Zastávka MHD v okolí");
  add("shop", 140, 520, 4, "Supermarket / potraviny");
  add("health", 260, 790, 5, "Poliklinika / lékárna");
  add("school", 220, 680, 6, "Základní / mateřská škola");
  add("park", 190, 640, 7, "Městský park / zeleň");

  return {
    source: "estimated",
    radiusM,
    locationScore: computeLocationScore(nearest, counts),
    counts,
    nearest,
    fetchedAt: new Date().toISOString(),
  };
}

/**
 * Automaticky načte body zájmu (MHD, metro, tramvaj, autobus, obchody, polikliniky, školy, parky)
 * z otevřených mapových dat OpenStreetMap (Overpass API) s cachováním a bezpečným fallbackem.
 */
export async function fetchNearbyPois(params: {
  lat: number;
  lng: number;
  city?: string | null;
  radiusM?: number;
  allowNetwork?: boolean;
}): Promise<NearbyPoiSummary> {
  const radiusM = params.radiusM ?? DEFAULT_RADIUS_M;
  const allowNetwork = params.allowNetwork ?? process.env.OFFLINE_POI !== "1";
  const key = cacheKey(params.lat, params.lng, radiusM);

  loadDiskCacheOnce();
  const cached = memoryCache.get(key);
  if (cached && cached.expiresAt > Date.now()) {
    return cached.summary;
  }

  if (!allowNetwork) {
    return buildEstimatedPoiSummary(params.lat, params.lng, params.city, radiusM);
  }

  const query = `[out:json][timeout:4];
(
  node["station"="subway"](around:${radiusM},${params.lat},${params.lng});
  node["railway"="tram_stop"](around:${radiusM},${params.lat},${params.lng});
  node["highway"="bus_stop"](around:${radiusM},${params.lat},${params.lng});
  nwr["shop"~"supermarket|convenience|mall"](around:${radiusM},${params.lat},${params.lng});
  nwr["amenity"~"clinic|hospital|doctors|pharmacy|school|kindergarten"](around:${radiusM},${params.lat},${params.lng});
  nwr["leisure"="park"](around:${radiusM},${params.lat},${params.lng});
);
out center 120;`;

  try {
    const res = await fetch(OVERPASS_URL, {
      method: "POST",
      headers: {
        "Content-Type": "application/x-www-form-urlencoded",
        "User-Agent": "ReaPorta-Valuation/1.0 (local dev)",
      },
      body: `data=${encodeURIComponent(query)}`,
      signal: AbortSignal.timeout(4500),
    });

    if (!res.ok) {
      return buildEstimatedPoiSummary(params.lat, params.lng, params.city, radiusM);
    }

    const json = (await res.json()) as { elements?: OverpassElement[] };
    const elements = json.elements ?? [];

    const counts: Record<PoiCategory, number> = {
      metro: 0,
      tram: 0,
      bus: 0,
      shop: 0,
      health: 0,
      school: 0,
      park: 0,
    };
    const nearest: Partial<Record<PoiCategory, NearbyPoiItem>> = {};

    for (const el of elements) {
      if (!el.tags) continue;
      const cat = classifyOverpassElement(el.tags);
      if (!cat) continue;
      const elLat = el.lat ?? el.center?.lat;
      const elLng = el.lon ?? el.center?.lon;
      if (typeof elLat !== "number" || typeof elLng !== "number") continue;

      const distanceM = haversineMeters(params.lat, params.lng, elLat, elLng);
      counts[cat] += 1;

      const name = el.tags.name?.trim() || DEFAULT_CATEGORY_NAMES[cat];
      const existing = nearest[cat];
      if (!existing || distanceM < existing.distanceM) {
        nearest[cat] = {
          category: cat,
          name,
          distanceM,
          walkMinutes: Math.max(1, Math.round(distanceM / 80)),
        };
      }
    }

    const summary: NearbyPoiSummary = {
      source: "osm",
      radiusM,
      locationScore: computeLocationScore(nearest, counts),
      counts,
      nearest,
      fetchedAt: new Date().toISOString(),
    };

    memoryCache.set(key, { expiresAt: Date.now() + CACHE_TTL_MS, summary });
    persistDiskCache();
    return summary;
  } catch {
    return buildEstimatedPoiSummary(params.lat, params.lng, params.city, radiusM);
  }
}
