/**
 * CLI skript pro hromadné ocenění aktivních inzerátů v databázi.
 * Vyhodnotí, zda je cena v dané lokalitě nízká (výhodná), férová nebo vysoká
 * podle m², stavu, PENB, vybavení a občanské vybavenosti / MHD z mapy (OpenStreetMap).
 *
 * Použití:
 *   pnpm job:valuate                 (rychlé ocenění všech aktivních inzerátů)
 *   pnpm job:valuate -- --limit=50   (omezení počtu)
 *   pnpm job:valuate -- --osm --limit=10  (včetně živých dotazů do OpenStreetMap Overpass API)
 *   pnpm job:valuate -- --slug=<slug>     (detailní rozpis pro jeden konkrétní inzerát)
 */
import "dotenv/config";
import { eq } from "drizzle-orm";
import { getDb } from "../src/db/client";
import { listings } from "../src/db/schema";
import { getAreaComparables, valuateListingById } from "../src/db/queries/valuation";
import { estimateListingPrice, type PriceValuationResult } from "../src/lib/valuation/estimate";
import { fetchNearbyPois } from "../src/lib/valuation/nearby-poi";
import { formatPrice } from "../src/lib/format";

function parseArgs() {
  const args = process.argv.slice(2);
  let limit: number | null = null;
  let useOsm = false;
  let slug: string | null = null;

  for (const arg of args) {
    if (arg === "--osm") useOsm = true;
    else if (arg.startsWith("--limit=")) {
      const n = Number(arg.slice("--limit=".length));
      if (Number.isFinite(n) && n > 0) limit = Math.floor(n);
    } else if (arg.startsWith("--slug=")) {
      slug = arg.slice("--slug=".length).trim();
    }
  }
  return { limit, useOsm, slug };
}

async function main() {
  const { limit, useOsm, slug } = parseArgs();
  const db = getDb();

  if (slug) {
    const [row] = await db
      .select({ id: listings.id, title: listings.title, slug: listings.slug })
      .from(listings)
      .where(eq(listings.slug, slug))
      .limit(1);

    if (!row) {
      console.error(`Inzerát se slugem "${slug}" nebyl nalezen.`);
      process.exit(1);
    }

    const res = await valuateListingById(row.id, { allowNetworkPoi: true });
    if (!res) {
      console.log(`Pro "${row.title}" nelze vypočítat ocenění (chybí cena nebo plocha).`);
      process.exit(0);
    }

    console.log(`\nOcenění: ${row.title}`);
    console.log(
      `Verdikt: ${res.verdict.toUpperCase()} (${res.diffPercent > 0 ? "+" : ""}${res.diffPercent} %)`,
    );
    console.log(
      `Nabídková cena: ${formatPrice(res.actualPrice)} | Odhad trhu: ${formatPrice(res.estimatedPrice)} (${formatPrice(res.rangeLow)} – ${formatPrice(res.rangeHigh)})`,
    );
    console.log(
      `Medián v oblasti (${res.areaScopeLabel}, ${res.comparablesCount} nabídek): ${res.areaMedianPricePerM2.toLocaleString("cs-CZ")} Kč/m²`,
    );
    console.log(`Okolí (zdroj: ${res.poi.source}, skóre ${res.poi.locationScore}/100):`);
    for (const item of Object.values(res.poi.nearest)) {
      if (item) {
        console.log(
          `  - ${item.category}: ${item.name} (${item.distanceM} m, ~${item.walkMinutes} min pěšky)`,
        );
      }
    }
    console.log("Faktory:");
    for (const f of res.factors) {
      console.log(
        `  - ${f.label}: ${f.impactPercent > 0 ? "+" : ""}${f.impactPercent} % (${f.detail})`,
      );
    }
    process.exit(0);
  }

  const rows = await db
    .select({
      id: listings.id,
      slug: listings.slug,
      title: listings.title,
      offerType: listings.offerType,
      category: listings.category,
      price: listings.price,
      priceUnit: listings.priceUnit,
      priceOnRequest: listings.priceOnRequest,
      usableArea: listings.usableArea,
      landArea: listings.landArea,
      condition: listings.condition,
      energyClass: listings.energyClass,
      amenities: listings.amenities,
      locationId: listings.locationId,
      city: listings.city,
      district: listings.district,
      lat: listings.lat,
      lng: listings.lng,
    })
    .from(listings)
    .where(eq(listings.status, "active"));

  const targetRows = limit ? rows.slice(0, limit) : rows;
  console.log(
    `Spouštím ocenění pro ${targetRows.length} z ${rows.length} aktivních inzerátů (OSM živě: ${useOsm ? "ANO" : "cache/odhad"})...`,
  );

  // Cache mediánů pro (offerType, category, locationId, city) ať je hromadný běh bleskový
  const compCache = new Map<string, Awaited<ReturnType<typeof getAreaComparables>>>();
  const results: Array<{ slug: string; title: string; city: string; val: PriceValuationResult }> =
    [];

  for (const r of targetRows) {
    const compKey = `${r.offerType}:${r.category}:${r.locationId}:${r.city}`;
    let comp = compCache.get(compKey);
    if (!comp) {
      comp = await getAreaComparables({
        listingId: r.id,
        offerType: r.offerType,
        category: r.category,
        locationId: r.locationId,
        city: r.city,
        district: r.district,
      });
      compCache.set(compKey, comp);
    }

    const poi = await fetchNearbyPois({
      lat: r.lat,
      lng: r.lng,
      city: r.city,
      allowNetwork: useOsm,
    });

    const val = estimateListingPrice({
      offerType: r.offerType,
      category: r.category,
      price: r.price !== null ? Number(r.price) : null,
      priceUnit: r.priceUnit,
      priceOnRequest: r.priceOnRequest,
      usableArea: r.usableArea !== null ? Number(r.usableArea) : null,
      landArea: r.landArea !== null ? Number(r.landArea) : null,
      condition: r.condition,
      energyClass: r.energyClass,
      amenities: r.amenities,
      areaMedianPricePerM2: comp.medianPricePerM2,
      comparablesCount: comp.count,
      areaScopeLabel: comp.scopeLabel,
      poi,
    });

    if (val) {
      results.push({ slug: r.slug, title: r.title, city: r.city, val });
    }
  }

  const low = results.filter((x) => x.val.verdict === "low");
  const fair = results.filter((x) => x.val.verdict === "fair");
  const high = results.filter((x) => x.val.verdict === "high");

  console.log(`\n=== Souhrn ocenění (${results.length} vyhodnocených nabídek) ===`);
  console.log(`  Výhodná cena (nízká):   ${low.length}`);
  console.log(`  Férová tržní cena:      ${fair.length}`);
  console.log(`  Nadprůměrná (vysoká):   ${high.length}`);

  const bestDeals = [...low].sort((a, b) => a.val.diffPercent - b.val.diffPercent).slice(0, 5);
  if (bestDeals.length > 0) {
    console.log("\nTop 5 nejvýhodnějších nabídek:");
    for (const d of bestDeals) {
      console.log(
        `  [${d.val.diffPercent} %] ${d.title} — ${formatPrice(d.val.actualPrice)} (odhad ${formatPrice(d.val.estimatedPrice)}, POI ${d.val.poi.locationScore}/100)`,
      );
    }
  }

  const priciest = [...high].sort((a, b) => b.val.diffPercent - a.val.diffPercent).slice(0, 5);
  if (priciest.length > 0) {
    console.log("\nTop 5 nejdražších oproti odhadu:");
    for (const d of priciest) {
      console.log(
        `  [+${d.val.diffPercent} %] ${d.title} — ${formatPrice(d.val.actualPrice)} (odhad ${formatPrice(d.val.estimatedPrice)}, POI ${d.val.poi.locationScore}/100)`,
      );
    }
  }

  process.exit(0);
}

main().catch((err) => {
  console.error("Chyba při oceňování:", err);
  process.exit(1);
});
